use std::{
    env,
    process::{Command, Output, Stdio},
    sync::atomic::{AtomicUsize, Ordering},
    thread::sleep,
    time::{Duration, Instant},
};
use tauri_plugin_sql::{Migration, MigrationKind};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

static SCRIPTS: AtomicUsize = AtomicUsize::new(0);

/// CREATE_NO_WINDOW: the register never sees a console flash.
const HIDDEN: u32 = 0x0800_0000;

/// Run PowerShell hidden, with the script as a UTF-8 file so quotes, accents and
/// non-ASCII printer names survive. Callers run this off the UI thread.
#[cfg(windows)]
fn powershell(script: &str, vars: &[(&str, String)], timeout: Duration) -> Result<String, String> {
    let file = env::temp_dir().join(format!(
        "kassa-{}-{}.ps1",
        std::process::id(),
        SCRIPTS.fetch_add(1, Ordering::Relaxed)
    ));

    let mut bytes = vec![0xEF, 0xBB, 0xBF];
    bytes.extend_from_slice(script.as_bytes());
    std::fs::write(&file, bytes).map_err(|error| error.to_string())?;

    let mut command = Command::new("powershell.exe");
    command
        .args(["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File"])
        .arg(&file)
        .creation_flags(HIDDEN)
        .stdin(Stdio::null())
        .stderr(Stdio::piped())
        .stdout(Stdio::piped());

    for (key, value) in vars {
        command.env(key, value);
    }

    let result = wait(command, timeout);
    let _ = std::fs::remove_file(&file);
    result
}

#[cfg(not(windows))]
fn powershell(_script: &str, _vars: &[(&str, String)], _timeout: Duration) -> Result<String, String> {
    Err("Printing needs Windows".into())
}

fn wait(mut command: Command, timeout: Duration) -> Result<String, String> {
    let mut child = command.spawn().map_err(|error| error.to_string())?;
    let started = Instant::now();

    while child.try_wait().map_err(|error| error.to_string())?.is_none() {
        if started.elapsed() > timeout {
            let _ = child.kill();
            return Err("PowerShell did not finish in time".into());
        }
        sleep(Duration::from_millis(40));
    }

    finish(child.wait_with_output().map_err(|error| error.to_string())?)
}

fn finish(output: Output) -> Result<String, String> {
    let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
    if !output.status.success() {
        return Err(if stderr.is_empty() {
            format!("PowerShell exited with {}", output.status)
        } else {
            stderr
        });
    }
    Ok(String::from_utf8_lossy(&output.stdout).trim().to_string())
}

/// The print registry first: it lists every installed queue in milliseconds and
/// needs no PrintManagement module. `Get-Printer` is the fallback because it can
/// sit for tens of seconds on machines with offline network printers.
fn printers() -> Result<Vec<String>, String> {
    let out = env::temp_dir().join(format!("kassa-printers-{}.txt", std::process::id()));
    let script = r#"$ErrorActionPreference = 'Stop'
$root = 'HKLM:\SYSTEM\CurrentControlSet\Control\Print\Printers'
$names = @()
if (Test-Path $root) { $names = @(Get-ChildItem $root | ForEach-Object { $_.PSChildName }) }
if ($names.Count -eq 0) {
  $names = @(Get-Printer -ErrorAction SilentlyContinue | ForEach-Object { $_.Name })
}
[IO.File]::WriteAllLines($env:KASSA_OUT, $names, (New-Object Text.UTF8Encoding($false)))
"#;

    let result = powershell(
        script,
        &[("KASSA_OUT", out.display().to_string())],
        Duration::from_secs(15),
    );

    let text = std::fs::read_to_string(&out).unwrap_or_default();
    let _ = std::fs::remove_file(&out);
    result?;

    Ok(text
        .lines()
        .map(str::trim)
        .filter(|name| !name.is_empty())
        .map(str::to_string)
        .collect())
}

#[derive(serde::Deserialize)]
struct PrintJob {
    printer: String,
    paper: String,
    lines: Vec<String>,
}

fn print(job: PrintJob) -> Result<(), String> {
    let file = env::temp_dir().join(format!("kassa-receipt-{}.txt", std::process::id()));
    std::fs::write(&file, job.lines.join("\r\n")).map_err(|error| error.to_string())?;

    let script = r#"$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$lines = Get-Content -LiteralPath $env:KASSA_LINES -Encoding UTF8
$doc = New-Object System.Drawing.Printing.PrintDocument
$doc.PrinterSettings.PrinterName = $env:KASSA_PRINTER
if (-not $doc.PrinterSettings.IsValid) { throw 'Printer is not installed' }
$doc.PrintController = New-Object System.Drawing.Printing.StandardPrintController
try {
  $paper = New-Object System.Drawing.Printing.PaperSize('Kassa', [int]([double]$env:KASSA_PAPER / 25.4 * 100), 4000)
  $doc.DefaultPageSettings.PaperSize = $paper
  $doc.DefaultPageSettings.Margins = New-Object System.Drawing.Printing.Margins(0, 0, 0, 0)
} catch { }
$font = New-Object System.Drawing.Font('Consolas', 8)
$script:receipt = $lines
$doc.add_PrintPage({
  param($sender, $event)
  $y = 2
  foreach ($line in $script:receipt) {
    $event.Graphics.DrawString($line, $font, [System.Drawing.Brushes]::Black, 0, $y)
    $y += 13
  }
  $event.HasMorePages = $false
})
$doc.Print()
"#;

    let result = powershell(
        script,
        &[
            ("KASSA_PRINTER", job.printer.clone()),
            ("KASSA_PAPER", job.paper.clone()),
            ("KASSA_LINES", file.display().to_string()),
        ],
        Duration::from_secs(20),
    );
    let _ = std::fs::remove_file(&file);
    result.map(|_| ())
}

fn autostart(enabled: bool) -> Result<(), String> {
    let exe = env::current_exe().map_err(|error| error.to_string())?;
    let script = r#"$ErrorActionPreference = 'Stop'
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
if ($env:KASSA_ENABLED -eq '1') {
  New-ItemProperty -Path $key -Name 'Kassa' -Value ('"' + $env:KASSA_EXE + '"') -PropertyType String -Force | Out-Null
} else {
  Remove-ItemProperty -Path $key -Name 'Kassa' -ErrorAction SilentlyContinue
}
"#;

    powershell(
        script,
        &[
            ("KASSA_ENABLED", if enabled { "1" } else { "0" }.into()),
            ("KASSA_EXE", exe.display().to_string()),
        ],
        Duration::from_secs(10),
    )
    .map(|_| ())
}

#[tauri::command]
async fn list_printers() -> Result<Vec<String>, String> {
    tauri::async_runtime::spawn_blocking(printers)
        .await
        .map_err(|error| error.to_string())?
}

#[tauri::command]
async fn print_receipt(job: PrintJob) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || print(job))
        .await
        .map_err(|error| error.to_string())?
}

#[tauri::command]
async fn set_autostart(enabled: bool) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || autostart(enabled))
        .await
        .map_err(|error| error.to_string())?
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let migrations = vec![
        Migration {
            version: 1,
            description: "init",
            sql: include_str!("../migrations/0001_init.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "product barcodes",
            sql: include_str!("../migrations/0002_barcode.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 3,
            description: "split payments",
            sql: include_str!("../migrations/0003_payments.sql"),
            kind: MigrationKind::Up,
        },
    ];

    tauri::Builder::default()
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:kassa.db", migrations)
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            list_printers,
            print_receipt,
            set_autostart
        ])
        .run(tauri::generate_context!())
        .expect("error while running Kassa");
}
