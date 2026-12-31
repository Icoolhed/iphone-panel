# Shares the whole of screen 1 in Discord. Discord's own command can only share a program, so this presses the same things you would,
# in Discord's window, without moving the mouse. 0: shared. 2: Discord's share button was not found. 3: it stopped in the middle, and share.txt says where.
param([string]$Name = 'Discord', [int]$Id = 0, [int]$Screen = 1, [string]$Notes = (Join-Path $PSScriptRoot 'share.txt'))
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
Add-Type -Namespace Win -Name Dow -MemberDefinition '[DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h); [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n);'
$A = [Windows.Automation.AutomationElement]; $T = [Windows.Automation.ControlType]
function Get-Window { $(if ($Id) { Get-Process -Id $Id -ErrorAction SilentlyContinue } else { Get-Process $Name -ErrorAction SilentlyContinue }) | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1 }
$p = Get-Window
if (-not $p) { if ($Name -eq 'Discord') { Start-Process 'shell:AppsFolder\com.squirrel.Discord.Discord' }; for ($i = 0; $i -lt 20 -and -not $p; $i++) { Start-Sleep -Milliseconds 250; $p = Get-Window } }
if (-not $p) { exit 2 }
if ([Win.Dow]::IsIconic($p.MainWindowHandle)) { [void][Win.Dow]::ShowWindow($p.MainWindowHandle, 4) }
$window = $A::FromHandle($p.MainWindowHandle)
$kinds = New-Object Windows.Automation.OrCondition(@($T::Button, $T::TabItem, $T::ListItem, $T::RadioButton, $T::Text, $T::Group, $T::Image, $T::Custom) | ForEach-Object { New-Object Windows.Automation.PropertyCondition($A::ControlTypeProperty, $_) })
function Get-Parts { $window.FindAll('Descendants', $kinds) | ForEach-Object { try { [pscustomobject]@{ Name = $_.Current.Name.Trim(); Kind = $_.Current.ControlType.ProgrammaticName; It = $_ } } catch {} } | Where-Object Name }
# The words may stand on something that cannot be pressed itself, so what is around them is tried too.
function Push-Part($e) {
  for ($i = 0; $e -and $i -lt 5; $i++) {
    $way = $null
    if ($e.TryGetCurrentPattern([Windows.Automation.InvokePattern]::Pattern, [ref]$way)) { $way.Invoke(); return $true }
    if ($e.TryGetCurrentPattern([Windows.Automation.SelectionItemPattern]::Pattern, [ref]$way)) { $way.Select(); return $true }
    $e = [Windows.Automation.TreeWalker]::ControlViewWalker.GetParent($e)
  }
  $false
}
function Step-Part($like, $ms) {
  $end = (Get-Date).AddMilliseconds($ms)
  do {
    $hit = Get-Parts | Where-Object { $_.Name -match $like } | Sort-Object { $_.Kind -eq 'ControlType.Text' }, { $_.Name.Length } | Select-Object -First 1
    if ($hit -and (Push-Part $hit.It)) { return $true }
    Start-Sleep -Milliseconds 120
  } while ((Get-Date) -lt $end)
  $false
}
# What was there before the sharing window came is never taken for a part of it.
$before = @(Get-Parts | ForEach-Object Name)
$one = "^((Hela )?(Sk.rm(en)?|Bildsk.rm)|(Entire )?Screen|Display) ?$Screen\b"
$live = '^(Go Live|G. live|B.rja (streama|s.nda|dela)|Starta (stream|s.ndning)\w*|S.nd live|Dela$|Share$)'
if (-not (Step-Part '^(Dela (din |ut )?(sk.rm|bildsk.rm)|Sk.rmdela|Sk.rmdelning|Share Your Screen|Share Screen)' 4000)) { exit 2 }
$at = 'screens'
if (Step-Part '^(Sk.rmar|Hela sk.rmen|Hel sk.rm|Bildsk.rmar|Screens|Entire Screen)$' 4000) {
  $at = 'screen'
  if (Step-Part $one 4000) {
    $at = 'live'
    # Some versions begin at once when a screen is picked, and then the window is gone.
    $done = Step-Part $live 1500
    for ($i = 0; -not $done -and $i -lt 8; $i++) {
      $now = @(Get-Parts); $new = $now | Where-Object { $_.Kind -match 'Button' -and $before -notcontains $_.Name -and $_.Name -match 'stream|live|s.nd|dela|share|start|b.rja' -and $_.Name -notmatch 'inte|not|sluta|stopp|stop|avsluta|end|ljud|sound|audio' } | Select-Object -First 1
      if ($new) { $done = Push-Part $new.It } elseif (-not ($now | Where-Object { $_.Name -match $one })) { $done = $true } else { Start-Sleep -Milliseconds 250 }
    }
    if ($done) { Remove-Item $Notes -ErrorAction SilentlyContinue; exit 0 }
  }
}
# Only what can be pressed, so no names of your windows or friends are kept. With the screens in front, all of its own buttons are.
@("stopped at: $at") + (Get-Parts | Where-Object { $_.Kind -match 'Button|TabItem' -and ($_.Name -match 'sk.rm|screen|live|stream|dela|share|program|applic|enhet|device|s.nd' -or ($at -ne 'screens' -and $before -notcontains $_.Name)) } | ForEach-Object { "$($_.Kind) $($_.Name)" }) | Out-File $Notes -Encoding utf8
exit 3
