$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$outDir = Join-Path $root 'docs'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$outPath = Join-Path $outDir 'Maareeye_Project_Presentation.pptx'

$ppLayoutBlank = 12
$msoFalse = 0
$msoTrue = -1
$shapeRoundedRect = 5
$shapeRect = 1
$shapeLine = 9

function Rgb($r, $g, $b) {
  return [int]($r + ($g * 256) + ($b * 65536))
}

function AddText($slide, $text, $x, $y, $w, $h, $size = 22, $bold = $false, $color = $null) {
  $box = $slide.Shapes.AddTextbox(1, $x, $y, $w, $h)
  $box.TextFrame.TextRange.Text = $text
  $box.TextFrame.TextRange.Font.Name = 'Aptos'
  $box.TextFrame.TextRange.Font.Size = $size
  $box.TextFrame.TextRange.Font.Bold = $(if ($bold) { $msoTrue } else { $msoFalse })
  if ($null -ne $color) { $box.TextFrame.TextRange.Font.Color.RGB = $color }
  return $box
}

function AddTitle($slide, $title, $subtitle = $null) {
  AddText $slide $title 48 34 860 50 30 $true (Rgb 16 24 40) | Out-Null
  if ($subtitle) {
    AddText $slide $subtitle 50 82 820 34 14 $false (Rgb 100 116 139) | Out-Null
  }
}

function AddBulletList($slide, [string[]]$items, $x, $y, $w, $h, $size = 18) {
  $box = AddText $slide ($items -join [Environment]::NewLine) $x $y $w $h $size $false (Rgb 30 41 59)
  $range = $box.TextFrame.TextRange
  $range.ParagraphFormat.Bullet.Visible = $msoTrue
  $range.ParagraphFormat.Bullet.Type = 1
  $range.ParagraphFormat.SpaceAfter = 8
  return $box
}

function AddCard($slide, $x, $y, $w, $h, $title, $body, $accent = $null) {
  $card = $slide.Shapes.AddShape($shapeRoundedRect, $x, $y, $w, $h)
  $card.Fill.ForeColor.RGB = Rgb 248 250 252
  $card.Line.ForeColor.RGB = Rgb 226 232 240
  if ($accent) {
    $bar = $slide.Shapes.AddShape($shapeRoundedRect, $x, $y, 7, $h)
    $bar.Fill.ForeColor.RGB = $accent
    $bar.Line.Visible = $msoFalse
  }
  AddText $slide $title ($x + 18) ($y + 14) ($w - 34) 26 16 $true (Rgb 15 23 42) | Out-Null
  AddText $slide $body ($x + 18) ($y + 46) ($w - 34) ($h - 54) 12 $false (Rgb 71 85 105) | Out-Null
}

function AddMockScreen($slide, $x, $y, $w, $h, $title, [string[]]$rows, $mode = 'dashboard') {
  $frame = $slide.Shapes.AddShape($shapeRoundedRect, $x, $y, $w, $h)
  $frame.Fill.ForeColor.RGB = Rgb 255 255 255
  $frame.Line.ForeColor.RGB = Rgb 203 213 225
  $top = $slide.Shapes.AddShape($shapeRect, $x, $y, $w, 34)
  $top.Fill.ForeColor.RGB = Rgb 15 23 42
  $top.Line.Visible = $msoFalse
  AddText $slide "Maareeye  |  $title" ($x + 14) ($y + 7) ($w - 28) 18 11 $true (Rgb 255 255 255) | Out-Null
  $side = $slide.Shapes.AddShape($shapeRect, $x, ($y + 34), 112, ($h - 34))
  $side.Fill.ForeColor.RGB = Rgb 248 250 252
  $side.Line.Visible = $msoFalse
  AddText $slide "Overview`nBudgets`nExpenses`nReports`nAlerts" ($x + 14) ($y + 54) 88 130 11 $false (Rgb 71 85 105) | Out-Null
  $cx = $x + 132
  $cy = $y + 56
  AddText $slide $title $cx $cy ($w - 160) 28 18 $true (Rgb 15 23 42) | Out-Null
  if ($mode -eq 'dashboard') {
    $colors = @((Rgb 99 102 241), (Rgb 34 211 238), (Rgb 16 185 129), (Rgb 245 158 11))
    for ($i = 0; $i -lt 4; $i++) {
      AddCard $slide ($cx + (($i % 2) * 178)) ($cy + 44 + ([math]::Floor($i / 2) * 72)) 160 56 $rows[$i] 'summary metric' $colors[$i]
    }
    AddCard $slide $cx ($cy + 206) 338 96 'Daily spending chart' 'Area chart and recent expense trend' (Rgb 99 102 241)
  } else {
    $table = $slide.Shapes.AddShape($shapeRoundedRect, $cx, ($cy + 44), ($w - 170), ($h - 120))
    $table.Fill.ForeColor.RGB = Rgb 248 250 252
    $table.Line.ForeColor.RGB = Rgb 226 232 240
    AddText $slide ($rows -join [Environment]::NewLine) ($cx + 18) ($cy + 62) ($w - 210) ($h - 150) 12 $false (Rgb 51 65 85) | Out-Null
  }
}

$ppt = New-Object -ComObject PowerPoint.Application
$ppt.Visible = $msoTrue
$presentation = $ppt.Presentations.Add($msoTrue)
$presentation.PageSetup.SlideWidth = 960
$presentation.PageSetup.SlideHeight = 540

function NewSlide {
  param($title, $subtitle = $null)
  $slide = $presentation.Slides.Add($presentation.Slides.Count + 1, $ppLayoutBlank)
  $bg = $slide.Background.Fill
  $bg.ForeColor.RGB = Rgb 255 255 255
  AddTitle $slide $title $subtitle
  return $slide
}

$s = NewSlide 'Maareeye' 'Personal Expense Budget Management System'
AddText $s 'Full-stack web application for planning budgets, tracking expenses, receiving overflow alerts, and viewing financial reports.' 50 150 540 120 24 $true (Rgb 15 23 42) | Out-Null
AddCard $s 640 135 250 210 'Tech Stack' "Frontend: React + Vite + Bootstrap`nBackend: Node.js + Express`nDatabase: Oracle Database`nAuthentication: JWT Bearer tokens" (Rgb 99 102 241)
AddText $s 'Prepared for project presentation' 50 440 500 26 14 $false (Rgb 100 116 139) | Out-Null

$s = NewSlide 'Project Overview' 'What the system does'
AddBulletList $s @(
  'Allows users to register, verify email, login, and manage profile details.',
  'Creates Daily, Weekly, and Monthly budgets with start and end dates.',
  'Logs expenses against a budget and category.',
  'Detects when a saved expense exceeds the selected budget.',
  'Shows reports by category, budget type, daily, weekly, monthly, and budget vs actual.',
  'Includes a budget assistant for natural-language finance questions.'
) 70 135 820 310 18 | Out-Null

$s = NewSlide 'Problem Statement' 'Why Maareeye is useful'
AddCard $s 70 140 250 210 'Manual tracking is hard' 'People often lose visibility over daily spending and only notice problems at the end of the month.' (Rgb 239 68 68)
AddCard $s 355 140 250 210 'Budgets need feedback' 'A budget is more useful when it warns the user immediately after spending goes over the plan.' (Rgb 245 158 11)
AddCard $s 640 140 250 210 'Reports need clarity' 'Users need clear summaries that explain where money went and which budgets need attention.' (Rgb 16 185 129)

$s = NewSlide 'Objectives' 'Main goals of the system'
AddBulletList $s @(
  'Make personal budgeting simple and fast.',
  'Give users separate budget periods: Daily, Weekly, Monthly.',
  'Organize expenses by category.',
  'Provide automatic overflow alerts.',
  'Generate useful charts and tables for decision making.',
  'Protect each user data with authentication and per-user database filtering.'
) 90 135 780 290 19 | Out-Null

$s = NewSlide 'System Architecture' 'High-level structure'
AddCard $s 70 165 220 145 'Frontend' "React SPA`nRoutes and pages`nAxios API client`nBootstrap UI" (Rgb 34 211 238)
AddCard $s 370 165 220 145 'Backend API' "Express server`nControllers/routes`nValidation/middleware`nJWT auth" (Rgb 99 102 241)
AddCard $s 670 165 220 145 'Database' "Oracle tables`nSequences/triggers`nConstraints/indexes`nPL/SQL support" (Rgb 16 185 129)
$l1 = $s.Shapes.AddLine(290, 238, 370, 238); $l1.Line.ForeColor.RGB = Rgb 148 163 184; $l1.Line.Weight = 2
$l2 = $s.Shapes.AddLine(590, 238, 670, 238); $l2.Line.ForeColor.RGB = Rgb 148 163 184; $l2.Line.Weight = 2
AddText $s 'HTTP JSON API' 302 215 70 18 11 $false (Rgb 100 116 139) | Out-Null
AddText $s 'Oracle SQL' 604 215 70 18 11 $false (Rgb 100 116 139) | Out-Null

$s = NewSlide 'Frontend Modules' 'React pages and user interface'
AddBulletList $s @(
  'Public pages: Home, About, Contact, Login, Register, Forgot Password.',
  'Protected dashboard layout with sidebar/topbar navigation.',
  'Dashboard overview with summary cards, charts, recent expenses, and alerts.',
  'Management pages for categories, budgets, expenses, reports, alerts, assistant, and profile.',
  'Reusable components: Modal, ConfirmDialog, SearchableSelect, SummaryCard, Money, EmptyState.'
) 75 130 810 300 18 | Out-Null

$s = NewSlide 'Backend Modules' 'Express API design'
AddBulletList $s @(
  'Auth controller: register request/verify, login, forgot password, Google OAuth callback, current user.',
  'User controller: profile update and password change.',
  'Categories, budgets, expenses controllers: CRUD operations.',
  'Reports controller: summary, by-category, by-budget-type, daily, weekly, monthly, budget-vs-actual, exceeded.',
  'Alerts controller: lists budget overflow alerts.',
  'Assistant controller: answers budget questions from real user data.'
) 75 130 810 310 17 | Out-Null

$s = NewSlide 'Database Design' 'Oracle schema'
AddCard $s 65 125 240 110 'users' 'id, full_name, email, password_hash, currency, timestamps' (Rgb 99 102 241)
AddCard $s 360 125 240 110 'budget_types' 'Daily, Weekly, Monthly lookup with days_span' (Rgb 34 211 238)
AddCard $s 655 125 240 110 'categories' 'Per-user category name, icon, color' (Rgb 16 185 129)
AddCard $s 65 285 240 110 'budgets' 'user_id, budget_type_id, amount, date range, notes' (Rgb 245 158 11)
AddCard $s 360 285 240 110 'expenses' 'budget_id, category_id, date, amount, description' (Rgb 239 68 68)
AddCard $s 655 285 240 110 'budget_alerts' 'budget_amount, spent_amount, exceeded_by, message' (Rgb 20 184 166)

$s = NewSlide 'Authentication Flow' 'Secure user access'
AddBulletList $s @(
  'User creates account, receives verification code, and verifies registration.',
  'Passwords are stored as hashes using bcryptjs.',
  'Login returns a signed JWT token and user profile.',
  'Frontend stores token in localStorage and sends Authorization: Bearer token.',
  'Protected API routes use requireAuth middleware before controllers run.',
  'Forgot password uses request, validate, and verify reset code flow.'
) 85 130 790 315 18 | Out-Null

$s = NewSlide 'Budget Overflow Logic' 'Core business rule'
AddBulletList $s @(
  'When an expense is created or updated, the API loads the selected budget.',
  'It sums existing expenses for that budget.',
  'It adds the new expense amount.',
  'If total spending is greater than budget amount, the expense is still saved.',
  'A budget_alerts row is inserted with budget amount, spent amount, exceeded amount, and message.',
  'The response returns a warning so the UI can show the user immediately.'
) 80 130 800 315 18 | Out-Null

$s = NewSlide 'Reports and Analytics' 'Decision support features'
AddBulletList $s @(
  'Summary report: total budgeted, total spent, remaining, today, week, month, and alerts.',
  'Category report: shows which spending categories are highest.',
  'Budget type report: compares Daily, Weekly, and Monthly spending.',
  'Daily, weekly, and monthly trend reports help users see behavior over time.',
  'Budget vs actual report compares each budget limit with real spending.',
  'Exceeded report provides a history of over-budget events.'
) 75 130 810 320 18 | Out-Null

$s = NewSlide 'Dashboard Screen' 'Main user overview'
AddMockScreen $s 80 125 800 340 'Dashboard Overview' @('Total budgeted', 'Total spent', 'Remaining', 'Alerts') 'dashboard'

$s = NewSlide 'Budgets Screen' 'Create and monitor budgets'
AddMockScreen $s 80 125 800 340 'Budgets' @('Filter by period', 'Weekly groceries | On track | progress bar', 'Monthly rent | On track | progress bar', 'Daily food | Almost full | progress bar', 'New budget form: period, name, amount, dates, notes') 'table'

$s = NewSlide 'Expenses Screen' 'Record spending'
AddMockScreen $s 80 125 800 340 'Expenses' @('Date | Category | Budget | Description | Amount', 'Groceries | Weekly groceries | Food items | $24.50', 'Transport | Daily travel | Bus pass | $12.00', 'Add/Edit expense modal validates required fields', 'Overflow warning appears when budget is exceeded') 'table'

$s = NewSlide 'Reports Screen' 'Charts and tables'
AddMockScreen $s 80 125 800 340 'Reports' @('Pie chart: spending by category', 'Bar chart: spending by budget type', 'Daily spending last 30 days', 'Weekly and monthly trend charts', 'Budget vs actual table and overflow log') 'table'

$s = NewSlide 'Assistant Screen' 'Budget questions in English and Somali'
AddBulletList $s @(
  'Assistant reads real budget, expense, category, alert, and summary data.',
  'It detects simple English and Somali budget questions.',
  'Example Somali questions: Lacag intee ii hartay? Category kee ugu kharash badan? Budget ma dhaafay?',
  'Answers include totals, remaining amount, top category, alerts, and saving advice.',
  'Optional LLM interpretation can help classify unclear user messages.'
) 85 130 790 315 18 | Out-Null

$s = NewSlide 'Security and Validation' 'Reliability features'
AddBulletList $s @(
  'Helmet adds secure HTTP headers.',
  'CORS controls allowed frontend origin.',
  'Express-validator checks request data before controller logic.',
  'JWT middleware protects all private API modules.',
  'Oracle constraints enforce valid amounts, date ranges, unique email, and foreign keys.',
  'Indexes improve lookup speed for user, budget, category, date, and alert queries.'
) 75 130 820 310 18 | Out-Null

$s = NewSlide 'Testing and Demo Data' 'How to run the project'
AddBulletList $s @(
  'Oracle setup: run backend/sql/schema.sql and backend/sql/seed.sql.',
  'Backend: cd backend, configure .env, run npm start or npm run dev.',
  'Frontend: cd frontend, run npm run dev, open http://localhost:5173.',
  'Demo account from seed data: demo@maareeye.app / Demo@1234.',
  'Health check: GET http://localhost:4000/health returns service status.'
) 80 135 800 280 18 | Out-Null

$s = NewSlide 'Conclusion' 'Project value'
AddBulletList $s @(
  'Maareeye solves a practical personal finance problem.',
  'The system combines a modern React interface with a structured Express API.',
  'Oracle database design keeps user data relational, constrained, and reportable.',
  'The most important feature is immediate budget overflow detection.',
  'Future improvements: richer charts, mobile layout refinements, notifications, PDF export, and bank import integration.'
) 80 135 800 280 18 | Out-Null

if (Test-Path $outPath) {
  Remove-Item -LiteralPath $outPath -Force
}
$presentation.SaveAs($outPath)
$presentation.Close()
$ppt.Quit()

[System.Runtime.InteropServices.Marshal]::ReleaseComObject($presentation) | Out-Null
[System.Runtime.InteropServices.Marshal]::ReleaseComObject($ppt) | Out-Null

Write-Output $outPath
