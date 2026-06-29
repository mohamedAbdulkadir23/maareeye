$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem

$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$docs = Join-Path $root 'docs'
$build = Join-Path $docs '_pptx_build'
$out = Join-Path $docs 'Maareeye_Project_Presentation.pptx'

New-Item -ItemType Directory -Force -Path $docs | Out-Null
if (Test-Path $build) {
  $resolved = (Resolve-Path $build).Path
  if (-not $resolved.StartsWith((Resolve-Path $docs).Path)) {
    throw "Refusing to remove unexpected path: $resolved"
  }
  Remove-Item -LiteralPath $build -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $build | Out-Null

function EnsureDir($path) {
  New-Item -ItemType Directory -Force -Path $path | Out-Null
}

function WriteUtf8($path, $text) {
  EnsureDir (Split-Path -Parent $path)
  [System.IO.File]::WriteAllText($path, $text, [System.Text.UTF8Encoding]::new($false))
}

function X($text) {
  return [System.Security.SecurityElement]::Escape([string]$text)
}

function Emu($pt) {
  return [int64]($pt * 12700)
}

function RgbHex($r, $g, $b) {
  return ('{0:X2}{1:X2}{2:X2}' -f $r, $g, $b)
}

function TextShape($id, $name, $x, $y, $w, $h, $text, $fontSize = 1800, $bold = $false, $color = '0F172A', $fill = $null, $bullet = $false) {
  $xE = Emu $x; $yE = Emu $y; $wE = Emu $w; $hE = Emu $h
  $b = if ($bold) { ' b="1"' } else { '' }
  $fillXml = if ($fill) { "<a:solidFill><a:srgbClr val=""$fill""/></a:solidFill>" } else { '<a:noFill/>' }
  $paras = @()
  foreach ($line in ([string]$text -split "`n")) {
    if ([string]::IsNullOrWhiteSpace($line)) { $line = ' ' }
    $bu = if ($bullet) { '<a:buChar char="•"/>' } else { '<a:buNone/>' }
    $paras += "<a:p><a:pPr>$bu</a:pPr><a:r><a:rPr lang=""en-US"" sz=""$fontSize""$b><a:solidFill><a:srgbClr val=""$color""/></a:solidFill></a:rPr><a:t>$(X $line)</a:t></a:r><a:endParaRPr lang=""en-US"" sz=""$fontSize""/></a:p>"
  }
  return @"
<p:sp>
  <p:nvSpPr><p:cNvPr id="$id" name="$(X $name)"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
  <p:spPr>
    <a:xfrm><a:off x="$xE" y="$yE"/><a:ext cx="$wE" cy="$hE"/></a:xfrm>
    <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
    $fillXml
    <a:ln><a:noFill/></a:ln>
  </p:spPr>
  <p:txBody><a:bodyPr wrap="square" inset="91440" anchor="t"/><a:lstStyle/>$($paras -join '')</p:txBody>
</p:sp>
"@
}

function RectShape($id, $name, $x, $y, $w, $h, $fill, $line = 'E2E8F0') {
  $xE = Emu $x; $yE = Emu $y; $wE = Emu $w; $hE = Emu $h
  return @"
<p:sp>
  <p:nvSpPr><p:cNvPr id="$id" name="$(X $name)"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
  <p:spPr>
    <a:xfrm><a:off x="$xE" y="$yE"/><a:ext cx="$wE" cy="$hE"/></a:xfrm>
    <a:prstGeom prst="roundRect"><a:avLst/></a:prstGeom>
    <a:solidFill><a:srgbClr val="$fill"/></a:solidFill>
    <a:ln w="9525"><a:solidFill><a:srgbClr val="$line"/></a:solidFill></a:ln>
  </p:spPr>
  <p:txBody><a:bodyPr/><a:lstStyle/><a:p/></p:txBody>
</p:sp>
"@
}

function SlideXml($title, $subtitle, [string[]]$items, $kind = 'bullets') {
  $shapes = New-Object System.Collections.Generic.List[string]
  $id = 2
  $shapes.Add((TextShape $id 'Title' 45 30 820 45 $title 2800 $true '0F172A')); $id++
  if ($subtitle) { $shapes.Add((TextShape $id 'Subtitle' 47 72 820 28 $subtitle 1300 $false '64748B')); $id++ }
  if ($kind -eq 'cards') {
    $x = 55; $y = 130; $cardW = 260; $cardH = 145
    for ($i = 0; $i -lt $items.Count; $i++) {
      $parts = $items[$i] -split '\|', 2
      $cx = $x + (($i % 3) * 300)
      $cy = $y + ([math]::Floor($i / 3) * 180)
      $colors = @('6366F1','22D3EE','10B981','F59E0B','EF4444','14B8A6')
      $shapes.Add((RectShape $id "Card $i" $cx $cy $cardW $cardH 'F8FAFC')); $id++
      $shapes.Add((RectShape $id "Accent $i" $cx $cy 7 $cardH $colors[$i % $colors.Count] $colors[$i % $colors.Count])); $id++
      $shapes.Add((TextShape $id "Card title $i" ($cx + 18) ($cy + 15) ($cardW - 30) 28 $parts[0] 1500 $true '0F172A')); $id++
      $body = if ($parts.Count -gt 1) { $parts[1] } else { '' }
      $shapes.Add((TextShape $id "Card body $i" ($cx + 18) ($cy + 48) ($cardW - 35) 84 ($body -replace ';', "`n") 1150 $false '475569')); $id++
    }
  } elseif ($kind -eq 'screen') {
    $shapes.Add((RectShape $id 'Screen frame' 80 120 800 340 'FFFFFF' 'CBD5E1')); $id++
    $shapes.Add((RectShape $id 'Top bar' 80 120 800 35 '0F172A' '0F172A')); $id++
    $shapes.Add((TextShape $id 'App title' 98 128 500 18 "Maareeye | $title" 1050 $true 'FFFFFF')); $id++
    $shapes.Add((RectShape $id 'Sidebar' 80 155 115 305 'F8FAFC' 'F8FAFC')); $id++
    $shapes.Add((TextShape $id 'Nav' 98 175 80 160 "Overview`nBudgets`nExpenses`nReports`nAlerts" 1050 $false '475569')); $id++
    $shapes.Add((TextShape $id 'Screen heading' 220 175 520 30 $title 1800 $true '0F172A')); $id++
    $shapes.Add((RectShape $id 'Content panel' 220 220 610 190 'F8FAFC' 'E2E8F0')); $id++
    $shapes.Add((TextShape $id 'Rows' 245 240 560 150 ($items -join "`n") 1200 $false '334155')); $id++
  } else {
    $shapes.Add((TextShape $id 'Bullets' 75 125 810 330 ($items -join "`n") 1650 $false '1E293B' $null $true)); $id++
  }
  return @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>
    <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
    <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
    $($shapes -join "`n")
  </p:spTree></p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>
"@
}

$slides = @(
  @{t='Maareeye'; s='Personal Expense Budget Management System'; k='cards'; i=@(
    'Project Summary|Full-stack web app for planning budgets, tracking expenses, overflow alerts, and reports.',
    'Technology|React + Vite;Node.js + Express;Oracle Database;JWT Auth',
    'Prepared For|Project presentation with system details, modules, workflows, and screen overview.'
  )},
  @{t='Project Overview'; s='What the system does'; i=@('User registration, email verification, login, and profile management.','Daily, Weekly, and Monthly budget creation.','Expense logging by budget and category.','Automatic budget overflow alerts.','Charts and reports for financial decisions.','Budget assistant for English and Somali questions.')},
  @{t='Problem Statement'; s='Why the system is needed'; k='cards'; i=@(
    'Manual tracking is hard|People often lose daily spending visibility.',
    'Budgets need feedback|Users should know immediately when they go over.',
    'Reports need clarity|Users need simple summaries showing where money went.'
  )},
  @{t='Objectives'; s='Main goals'; i=@('Make personal budgeting simple and fast.','Support Daily, Weekly, and Monthly budget periods.','Organize expenses using custom categories.','Warn users when spending exceeds a budget.','Provide reports and charts for decision making.','Protect each user data with authentication and per-user filtering.')},
  @{t='System Architecture'; s='High-level structure'; k='cards'; i=@(
    'Frontend|React SPA;Routes and layouts;Axios API client;Bootstrap UI',
    'Backend API|Express server;Controllers and routes;Validation middleware;JWT auth',
    'Database|Oracle tables;Sequences and triggers;Constraints and indexes'
  )},
  @{t='Frontend Modules'; s='React pages and UI'; i=@('Public pages: Home, About, Contact, Login, Register, Forgot Password.','Protected dashboard layout with sidebar and topbar.','Dashboard overview with cards, charts, recent expenses, and alerts.','Management pages for categories, budgets, expenses, reports, alerts, assistant, and profile.','Reusable components include Modal, ConfirmDialog, SearchableSelect, SummaryCard, Money, and EmptyState.')},
  @{t='Backend Modules'; s='Express API design'; i=@('Auth: register request/verify, login, forgot password, Google OAuth callback, current user.','Users: profile update and password change.','Categories, budgets, and expenses: CRUD operations.','Reports: summary, by category, by budget type, daily, weekly, monthly, budget vs actual, exceeded.','Alerts: list budget overflow events.','Assistant: answers budget questions from real user data.')},
  @{t='Database Design'; s='Oracle schema'; k='cards'; i=@(
    'users|full_name;email;password_hash;currency;timestamps',
    'budget_types|Daily;Weekly;Monthly;days_span',
    'categories|Per-user category;icon;color',
    'budgets|user_id;budget_type_id;amount;date range;notes',
    'expenses|budget_id;category_id;date;amount;description',
    'budget_alerts|budget_amount;spent_amount;exceeded_by;message'
  )},
  @{t='Authentication Flow'; s='Secure access'; i=@('User creates account and verifies code.','Passwords are hashed with bcryptjs.','Login returns JWT token and user profile.','Frontend stores token and sends Authorization: Bearer token.','Private API modules use requireAuth middleware.','Forgot password uses request, validate, and verify reset-code flow.')},
  @{t='Budget Overflow Logic'; s='Core business rule'; i=@('API loads the selected budget when an expense is saved.','It sums existing expenses for that budget.','It adds the new expense amount.','If total spending exceeds budget amount, the expense is still saved.','A budget_alerts row is inserted with exceeded amount and message.','The response returns a warning so the UI can notify the user immediately.')},
  @{t='Reports and Analytics'; s='Decision support'; i=@('Summary: total budgeted, total spent, remaining, today, week, month, and alerts.','By category: shows where money is spent most.','By budget type: compares Daily, Weekly, and Monthly spending.','Daily, weekly, and monthly trend reports show behavior over time.','Budget vs actual compares limits with real spending.','Exceeded report stores over-budget history.')},
  @{t='Dashboard Screen'; s='Main overview'; k='screen'; i=@('Total budgeted | Total spent | Remaining | Alerts','Daily spending chart','Budget usage list','Recent expenses','Over-budget watchlist')},
  @{t='Budgets Screen'; s='Create and monitor budgets'; k='screen'; i=@('Filter by period','Budget cards with status badge and progress bar','Create/edit modal: period, name, amount, dates, notes','Protects budgets already used by expenses')},
  @{t='Expenses Screen'; s='Record spending'; k='screen'; i=@('Date | Category | Budget | Description | Amount','Filters by budget, category, type, and date range','Add/edit modal validates required fields','Overflow warning appears when a save exceeds budget')},
  @{t='Reports Screen'; s='Charts and tables'; k='screen'; i=@('Pie chart: spending by category','Bar chart: spending by budget type','Daily spending last 30 days','Weekly and monthly trend charts','Budget vs actual and overflow log')},
  @{t='Assistant Screen'; s='English and Somali budget questions'; i=@('Assistant reads real budget, expense, category, alert, and summary data.','It detects simple English and Somali budget questions.','Somali examples: Lacag intee ii hartay? Category kee ugu kharash badan? Budget ma dhaafay?','Answers include totals, remaining amount, top category, alerts, and saving advice.','Optional LLM interpretation can classify unclear messages.')},
  @{t='Security and Validation'; s='Reliability features'; i=@('Helmet adds secure HTTP headers.','CORS controls allowed frontend origins.','Express-validator checks request data before controller logic.','JWT middleware protects private API modules.','Oracle constraints enforce valid amounts, date ranges, unique emails, and foreign keys.','Indexes improve lookup speed for user, budget, category, date, and alert queries.')},
  @{t='Testing and Demo'; s='How to run the system'; i=@('Oracle setup: run backend/sql/schema.sql and backend/sql/seed.sql.','Backend: configure backend/.env and run npm start or npm run dev.','Frontend: run npm run dev and open http://localhost:5173.','Demo account: demo@maareeye.app / Demo@1234.','Health check: GET http://localhost:4000/health returns service status.')},
  @{t='Conclusion'; s='Project value'; i=@('Maareeye solves a practical personal finance problem.','The system combines a modern React interface with a structured Express API.','Oracle keeps user data relational, constrained, and reportable.','The most important feature is immediate budget overflow detection.','Future improvements: richer charts, mobile polish, notifications, PDF export, and bank import integration.')}
)

EnsureDir (Join-Path $build '_rels')
EnsureDir (Join-Path $build 'docProps')
EnsureDir (Join-Path $build 'ppt/_rels')
EnsureDir (Join-Path $build 'ppt/slides')
EnsureDir (Join-Path $build 'ppt/slideLayouts/_rels')
EnsureDir (Join-Path $build 'ppt/slideMasters/_rels')
EnsureDir (Join-Path $build 'ppt/theme')

$overrides = @(
  '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>',
  '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>',
  '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>',
  '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>',
  '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>',
  '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>'
)
for ($i = 1; $i -le $slides.Count; $i++) {
  $overrides += "<Override PartName=""/ppt/slides/slide$i.xml"" ContentType=""application/vnd.openxmlformats-officedocument.presentationml.slide+xml""/>"
}

WriteUtf8 (Join-Path $build '[Content_Types].xml') @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  $($overrides -join "`n  ")
</Types>
"@

WriteUtf8 (Join-Path $build '_rels/.rels') @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>
"@

$now = (Get-Date).ToUniversalTime().ToString('s') + 'Z'
WriteUtf8 (Join-Path $build 'docProps/core.xml') @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>Maareeye Project Presentation</dc:title>
  <dc:creator>Codex</dc:creator>
  <cp:lastModifiedBy>Codex</cp:lastModifiedBy>
  <dcterms:created xsi:type="dcterms:W3CDTF">$now</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">$now</dcterms:modified>
</cp:coreProperties>
"@

WriteUtf8 (Join-Path $build 'docProps/app.xml') @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">
  <Application>Codex OpenXML</Application>
  <PresentationFormat>On-screen Show (16:9)</PresentationFormat>
  <Slides>$($slides.Count)</Slides>
</Properties>
"@

$slideIds = @()
$rels = @('<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>')
for ($i = 1; $i -le $slides.Count; $i++) {
  $rid = $i + 1
  $sid = 255 + $i
  $slideIds += "<p:sldId id=""$sid"" r:id=""rId$rid""/>"
  $rels += "<Relationship Id=""rId$rid"" Type=""http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide"" Target=""slides/slide$i.xml""/>"
  $slide = $slides[$i - 1]
  $kind = if ($slide.ContainsKey('k')) { $slide.k } else { 'bullets' }
  WriteUtf8 (Join-Path $build "ppt/slides/slide$i.xml") (SlideXml $slide.t $slide.s $slide.i $kind)
}

WriteUtf8 (Join-Path $build 'ppt/presentation.xml') @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>$($slideIds -join '')</p:sldIdLst>
  <p:sldSz cx="12192000" cy="6858000" type="wide"/>
  <p:notesSz cx="6858000" cy="9144000"/>
  <p:defaultTextStyle/>
</p:presentation>
"@

WriteUtf8 (Join-Path $build 'ppt/_rels/presentation.xml.rels') @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  $($rels -join "`n  ")
</Relationships>
"@

WriteUtf8 (Join-Path $build 'ppt/slideMasters/slideMaster1.xml') @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
  <p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles>
</p:sldMaster>
"@

WriteUtf8 (Join-Path $build 'ppt/slideMasters/_rels/slideMaster1.xml.rels') @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>
"@

WriteUtf8 (Join-Path $build 'ppt/slideLayouts/slideLayout1.xml') @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1">
  <p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sldLayout>
"@

WriteUtf8 (Join-Path $build 'ppt/slideLayouts/_rels/slideLayout1.xml.rels') @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>
"@

WriteUtf8 (Join-Path $build 'ppt/theme/theme1.xml') @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Maareeye">
  <a:themeElements>
    <a:clrScheme name="Maareeye"><a:dk1><a:srgbClr val="0F172A"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="1E293B"/></a:dk2><a:lt2><a:srgbClr val="F8FAFC"/></a:lt2><a:accent1><a:srgbClr val="6366F1"/></a:accent1><a:accent2><a:srgbClr val="22D3EE"/></a:accent2><a:accent3><a:srgbClr val="10B981"/></a:accent3><a:accent4><a:srgbClr val="F59E0B"/></a:accent4><a:accent5><a:srgbClr val="EF4444"/></a:accent5><a:accent6><a:srgbClr val="14B8A6"/></a:accent6><a:hlink><a:srgbClr val="2563EB"/></a:hlink><a:folHlink><a:srgbClr val="7C3AED"/></a:folHlink></a:clrScheme>
    <a:fontScheme name="Aptos"><a:majorFont><a:latin typeface="Aptos Display"/></a:majorFont><a:minorFont><a:latin typeface="Aptos"/></a:minorFont></a:fontScheme>
    <a:fmtScheme name="Maareeye"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>
  </a:themeElements>
</a:theme>
"@

if (Test-Path $out) { Remove-Item -LiteralPath $out -Force }
[System.IO.Compression.ZipFile]::CreateFromDirectory($build, $out)

Write-Output $out
