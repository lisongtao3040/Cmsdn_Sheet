<#
.SYNOPSIS
    Read-only connectivity / schema / compatibility test for table m_temp
    (the target table of the SheetDemoForTable generic maintenance page).

.DESCRIPTION
    Runs these checks in order:
      1. SQL Server connectivity with the given connection string (+ timing)
      2. table existence, and similar-name suggestions when it is missing
      3. column layout, primary key, identity / computed / default flags
      4. row count (Table2.cnt equivalent)
      5. sample rows (Table1 equivalent)
      6. per-column compatibility with SheetDemoForTable.validateValue()
         (see SheetDemoForTable_优化点.md item A2: an unsupported type makes
          the [Update] button spin forever)
      7. insert/update risk: NOT NULL without default, identity, computed
      8. optional write-permission check: UPDATE inside a transaction that is
         ALWAYS rolled back (nothing is kept in the database)

    Nothing is written to the database. -CheckWrite only runs UPDATE inside a
    transaction which is rolled back in the finally block.

    Exit code: 0 = no FAIL, 1 = at least one FAIL.

.PARAMETER ConnectionString
    Defaults to the development server of this project.
    Can also be supplied through the environment variable SHEET_TEST_CONN.

.PARAMETER Table
    Table name, optionally schema qualified: m_temp or dbo.m_temp

.PARAMETER SampleSize
    How many rows to dump (default 10).

.PARAMETER Timeout
    Connect timeout / command timeout in seconds (default 15).

.PARAMETER CheckWrite
    Also verify that the login can UPDATE one row (rolled back afterwards).

.PARAMETER AsJson
    Write <table>_sample.json shaped like GetTableInfoAndData's
    Table0 / Table1 / Table2, useful to compare with the .asmx response.

.EXAMPLE
    powershell -NoProfile -ExecutionPolicy Bypass -File .\Test-Mtemp.ps1

.EXAMPLE
    powershell -NoProfile -ExecutionPolicy Bypass -File .\Test-Mtemp.ps1 -CheckWrite -AsJson -SampleSize 20
#>
[CmdletBinding()]
param(
    [string]$ConnectionString = 'Data Source=10.160.200.39;Initial Catalog=sapfront_if_cooperation;Persist Security Info=True;User ID=sa;Password=lixil@2014;',
    [string]$Table = 'm_temp',
    [int]$SampleSize = 10,
    [int]$Timeout = 15,
    [switch]$CheckWrite,
    [switch]$AsJson,
    [string]$OutDir = $PSScriptRoot
)

$ErrorActionPreference = 'Stop'
$script:QueryTimeout = $Timeout
$script:Results = New-Object System.Collections.Generic.List[object]

if (-not $PSBoundParameters.ContainsKey('ConnectionString') -and $env:SHEET_TEST_CONN) {
    $ConnectionString = $env:SHEET_TEST_CONN
}
if ([string]::IsNullOrWhiteSpace($OutDir)) { $OutDir = (Get-Location).Path }

# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------
function Write-Section {
    param([string]$Title)
    Write-Host ''
    Write-Host ('=== ' + $Title + ' ' + ('=' * [Math]::Max(3, 62 - $Title.Length))) -ForegroundColor Cyan
}

function Add-Result {
    param(
        [Parameter(Mandatory)][string]$Name,
        [Parameter(Mandatory)][ValidateSet('PASS', 'WARN', 'FAIL', 'INFO', 'SKIP')][string]$Status,
        [string]$Detail = ''
    )
    $script:Results.Add([pscustomobject]@{ Name = $Name; Status = $Status; Detail = $Detail }) | Out-Null
    $color = switch ($Status) {
        'PASS' { 'Green' }
        'WARN' { 'Yellow' }
        'FAIL' { 'Red' }
        'SKIP' { 'DarkGray' }
        default { 'Gray' }
    }
    Write-Host ('  [{0,-4}] {1}' -f $Status, $Name) -ForegroundColor $color
    if ($Detail) { Write-Host ('         ' + $Detail) -ForegroundColor DarkGray }
}

function Get-SafeConnectionString([string]$cs) {
    # mask the password without touching any SqlClient type (safe before the provider is loaded)
    return ($cs -replace '(?i)(password\s*=\s*)[^;]*', '${1}***')
}

function Initialize-SqlClient {
    if ('System.Data.SqlClient.SqlConnection' -as [type]) { return }
    foreach ($asm in @('System.Data', 'System.Data.SqlClient')) {
        try {
            Add-Type -AssemblyName $asm -ErrorAction Stop
            if ('System.Data.SqlClient.SqlConnection' -as [type]) { return }
        } catch { }
    }
    throw 'System.Data.SqlClient is not available. Run with Windows PowerShell 5.1 (powershell.exe).'
}

function Invoke-Query {
    param(
        [Parameter(Mandatory)]$Conn,
        [Parameter(Mandatory)][string]$Sql,
        [hashtable]$Parameters = @{},
        $Transaction
    )
    $cmd = $Conn.CreateCommand()
    try {
        $cmd.CommandText = $Sql
        $cmd.CommandTimeout = $script:QueryTimeout
        if ($Transaction) { $cmd.Transaction = $Transaction }
        foreach ($k in @($Parameters.Keys)) {
            $v = $Parameters[$k]
            if ($null -eq $v) { $v = [DBNull]::Value }
            [void]$cmd.Parameters.AddWithValue('@' + $k, $v)
        }
        $adapter = New-Object System.Data.SqlClient.SqlDataAdapter $cmd
        $dt = New-Object System.Data.DataTable
        [void]$adapter.Fill($dt)
        return $dt
    } finally {
        $cmd.Dispose()
    }
}

function Invoke-Scalar {
    param(
        [Parameter(Mandatory)]$Conn,
        [Parameter(Mandatory)][string]$Sql,
        [hashtable]$Parameters = @{}
    )
    $cmd = $Conn.CreateCommand()
    try {
        $cmd.CommandText = $Sql
        $cmd.CommandTimeout = $script:QueryTimeout
        foreach ($k in @($Parameters.Keys)) {
            $v = $Parameters[$k]
            if ($null -eq $v) { $v = [DBNull]::Value }
            [void]$cmd.Parameters.AddWithValue('@' + $k, $v)
        }
        return $cmd.ExecuteScalar()
    } finally {
        $cmd.Dispose()
    }
}

function Get-QuotedName([string]$schema, [string]$name) {
    return ('[{0}].[{1}]' -f $schema.Replace(']', ']]'), $name.Replace(']', ']]'))
}

function Get-ColumnQuoted([string]$name) {
    return ('[{0}]' -f $name.Replace(']', ']]'))
}

# --------------------------------------------------------------------------
# main
# --------------------------------------------------------------------------
$schemaName = 'dbo'
$tableName = $Table
if ($Table.Contains('.')) {
    $idx = $Table.IndexOf('.')
    $schemaName = $Table.Substring(0, $idx)
    $tableName = $Table.Substring($idx + 1)
}

Write-Host ''
Write-Host '############################################################' -ForegroundColor White
Write-Host '# SheetDemoForTable - m_temp test program                  #' -ForegroundColor White
Write-Host '############################################################' -ForegroundColor White
Write-Host ('  server / db : ' + (Get-SafeConnectionString $ConnectionString))
Write-Host ('  table       : ' + $schemaName + '.' + $tableName)
Write-Host ('  mode        : ' + $(if ($CheckWrite) { 'READ + transactional UPDATE (rolled back)' } else { 'READ ONLY' }))
Write-Host ('  sample size : ' + $SampleSize)
Write-Host ('  powershell  : ' + $PSVersionTable.PSVersion.ToString())

$conn = $null

try {
    # ----------------------------------------------------------------------
    Write-Section '1. provider / connectivity'
    Initialize-SqlClient
    $clientType = 'System.Data.SqlClient.SqlConnection' -as [type]
    Add-Result 'SqlClient provider loaded' 'PASS' ('System.Data.SqlClient ' + $clientType.Assembly.GetName().Version.ToString())

    $builder = New-Object System.Data.SqlClient.SqlConnectionStringBuilder $ConnectionString
    $builder.ConnectTimeout = $Timeout
    $builder.ApplicationName = 'SheetDemoForTable-Test'

    $conn = New-Object System.Data.SqlClient.SqlConnection $builder.ConnectionString
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    try {
        $conn.Open()
        $sw.Stop()
        Add-Result 'connection opened' 'PASS' ('elapsed ' + $sw.ElapsedMilliseconds + ' ms, state=' + $conn.State)
    } catch {
        $sw.Stop()
        $ex = $_.Exception
        $isSqlException = $ex.GetType().FullName -eq 'System.Data.SqlClient.SqlException'
        $number = if ($isSqlException) { $ex.Number } else { -1 }
        $hint = switch ($number) {
            2 { 'Server/DNS not resolved or wrong instance name.' }
            53 { 'Network path not found: check firewall / TCP 1433 / SQL Browser for named instances.' }
            40 { 'Cannot open connection: enable TCP/IP in SQL Server Configuration Manager, restart the service.' }
            18456 { 'Login failed: check User ID / Password and mixed-mode authentication.' }
            4060 { 'Cannot open database: check Initial Catalog and login permissions.' }
            10054 { 'Connection reset: probably TLS. Try adding Encrypt=False;TrustServerCertificate=True;' }
            -1 { 'Not a SqlException: check the connection string syntax and the PowerShell version (use 5.1).' }
            default { 'See the message above.' }
        }
        Add-Result 'connection opened' 'FAIL' ('error ' + $number + ': ' + $ex.Message + ' | hint: ' + $hint)
        throw
    }

    $info = Invoke-Query -Conn $conn -Sql @'
SELECT @@SERVERNAME AS ServerName, DB_NAME() AS DbName, SUSER_SNAME() AS LoginName,
       CAST(SERVERPROPERTY('ProductVersion') AS varchar(50)) AS ProductVersion,
       CAST(SERVERPROPERTY('Edition') AS varchar(100)) AS Edition
'@
    $r = $info.Rows[0]
    Write-Host ('         server={0}  db={1}  login={2}' -f $r['ServerName'], $r['DbName'], $r['LoginName']) -ForegroundColor DarkGray
    Write-Host ('         version={0} ({1})' -f $r['ProductVersion'], $r['Edition']) -ForegroundColor DarkGray
    Add-Result 'database context' 'PASS' ('DB_NAME()=' + $r['DbName'])
    if (([string]$r['LoginName']) -eq 'sa') {
        Add-Result 'login is sa' 'WARN' 'Using sa behind a maintenance page is a security risk; use a least-privilege login in production.'
    }

    # ----------------------------------------------------------------------
    Write-Section '2. table existence'
    $tblSql = @'
SELECT s.name AS SchemaName, t.name AS TableName, t.object_id AS ObjectId,
       t.create_date AS CreatedAt, t.modify_date AS ModifiedAt
FROM sys.tables t
JOIN sys.schemas s ON s.schema_id = t.schema_id
WHERE s.name = @Schema AND t.name = @Table
'@
    $tbl = Invoke-Query -Conn $conn -Sql $tblSql -Parameters @{ Schema = $schemaName; Table = $tableName }

    if ($tbl.Rows.Count -eq 0) {
        # the schema may be wrong: try to find the table by name only
        $anySchema = Invoke-Query -Conn $conn -Sql $tblSql.Replace('s.name = @Schema AND ', '') -Parameters @{ Table = $tableName }
        if ($anySchema.Rows.Count -gt 0) {
            $schemaName = [string]$anySchema.Rows[0]['SchemaName']
            $tbl = $anySchema
            Add-Result ('schema auto-detected: ' + $schemaName) 'WARN' ('requested ' + $Table + ' but the table lives in [' + $schemaName + ']')
        }
    }

    if ($tbl.Rows.Count -eq 0) {
        $like = $tableName
        if ($like.Length -gt 4) { $like = $like.Substring(0, 4) }
        $similar = Invoke-Query -Conn $conn -Sql @'
SELECT TOP (20) s.name AS SchemaName, t.name AS TableName
FROM sys.tables t JOIN sys.schemas s ON s.schema_id = t.schema_id
WHERE t.name LIKE @Pattern
ORDER BY t.name
'@ -Parameters @{ Pattern = ('%' + $like + '%') }
        $names = @()
        foreach ($row in $similar.Rows) { $names += ([string]$row['SchemaName'] + '.' + [string]$row['TableName']) }
        $suggestion = if ($names.Count -gt 0) { 'similar tables: ' + ($names -join ', ') } else { 'no similar table name found' }
        Add-Result ('table ' + $schemaName + '.' + $tableName) 'FAIL' $suggestion
        throw ('Table ' + $schemaName + '.' + $tableName + ' does not exist in database ' + $r['DbName'] + '.')
    }

    $trow = $tbl.Rows[0]
    $objectId = [int]$trow['ObjectId']
    $realSchema = [string]$trow['SchemaName']
    $realTable = [string]$trow['TableName']
    $quotedTable = Get-QuotedName $realSchema $realTable
    Add-Result ('table ' + $realSchema + '.' + $realTable) 'PASS' ('object_id=' + $objectId + ', modified=' + $trow['ModifiedAt'])

    # ----------------------------------------------------------------------
    Write-Section '3. columns / primary key'
    $colDt = Invoke-Query -Conn $conn -Sql @'
SELECT c.column_id AS ColumnId, c.name AS ColumnName, ty.name AS DataType,
       c.max_length AS MaxLength, c.precision AS [Precision], c.scale AS Scale,
       c.is_nullable AS IsNullable, c.is_identity AS IsIdentity, c.is_computed AS IsComputed,
       CASE WHEN ty.name IN ('timestamp', 'rowversion') THEN 1 ELSE 0 END AS IsRowVersion,
       CASE WHEN dc.object_id IS NULL THEN 0 ELSE 1 END AS HasDefault,
       CASE WHEN pk.column_id IS NULL THEN 0 ELSE 1 END AS IsPrimaryKey,
       c.collation_name AS CollationName
FROM sys.columns c
JOIN sys.types ty ON ty.user_type_id = c.user_type_id
LEFT JOIN sys.default_constraints dc
       ON dc.parent_object_id = c.object_id AND dc.parent_column_id = c.column_id
LEFT JOIN (
    SELECT ic.object_id, ic.column_id
    FROM sys.indexes i
    JOIN sys.index_columns ic ON ic.object_id = i.object_id AND ic.index_id = i.index_id
    WHERE i.is_primary_key = 1
) pk ON pk.object_id = c.object_id AND pk.column_id = c.column_id
WHERE c.object_id = @ObjectId
ORDER BY c.column_id
'@ -Parameters @{ ObjectId = $objectId }

    $columns = New-Object System.Collections.Generic.List[object]
    foreach ($row in $colDt.Rows) {
        $type = [string]$row['DataType']
        $max = [int]$row['MaxLength']
        # DataLength the way the page expects it: characters for n-types, 0 = unlimited
        $len = $max
        if ($type -in @('nchar', 'nvarchar')) { $len = if ($max -lt 0) { 0 } else { [int]($max / 2) } }
        elseif ($max -lt 0) { $len = 0 }
        $columns.Add([pscustomobject]@{
                ColumnId     = [int]$row['ColumnId']
                ColumnName   = [string]$row['ColumnName']
                DataType     = $type
                DataLength   = $len
                Precision    = $row['Precision']
                Scale        = $row['Scale']
                IsNullable   = ([int]$row['IsNullable'] -eq 1)
                IsPrimaryKey = ([int]$row['IsPrimaryKey'] -eq 1)
                IsIdentity   = ([int]$row['IsIdentity'] -eq 1)
                IsComputed   = ([int]$row['IsComputed'] -eq 1)
                IsRowVersion = ([int]$row['IsRowVersion'] -eq 1)
                HasDefault   = ([int]$row['HasDefault'] -eq 1)
            }) | Out-Null
    }

    $columns | Format-Table -AutoSize -Property ColumnId, ColumnName, DataType, DataLength, IsPrimaryKey, IsNullable, IsIdentity, IsComputed, HasDefault | Out-String -Width 220 | Write-Host

    Add-Result 'column count' 'PASS' ([string]$columns.Count + ' columns')
    $pkCols = @($columns | Where-Object { $_.IsPrimaryKey })
    if ($pkCols.Count -eq 0) {
        Add-Result 'primary key' 'FAIL' 'no primary key: UPDATE / DELETE cannot locate a row, SheetDemoForTable is not usable on this table.'
    } else {
        $pkNames = @($pkCols | ForEach-Object { $_.ColumnName })
        Add-Result 'primary key' 'PASS' ('PK = ' + ($pkNames -join ', ') + ' (' + $pkCols.Count + ' column(s))')
    }

    # ----------------------------------------------------------------------
    Write-Section '4. row count / sample rows'
    $cnt = Invoke-Scalar -Conn $conn -Sql ('SELECT COUNT_BIG(*) FROM ' + $quotedTable)
    $totalRows = [long]$cnt
    Add-Result 'row count' 'PASS' ([string]$totalRows + ' rows (Table2.cnt)')
    if ($totalRows -eq 0) {
        Add-Result 'table is empty' 'WARN' 'no data to render; the page will show only the blank input rows.'
    }

    $orderBy = ''
    if ($pkCols.Count -gt 0) {
        $orderBy = ' ORDER BY ' + (($pkCols | ForEach-Object { Get-ColumnQuoted $_.ColumnName }) -join ', ')
    }
    $sampleSql = 'SELECT TOP (' + [Math]::Max(1, $SampleSize) + ') * FROM ' + $quotedTable + $orderBy
    $sample = Invoke-Query -Conn $conn -Sql $sampleSql

    $showCols = @($sample.Columns | Select-Object -First 15 | ForEach-Object { $_.ColumnName })
    if ($sample.Columns.Count -gt $showCols.Count) {
        Write-Host ('         (showing first ' + $showCols.Count + ' of ' + $sample.Columns.Count + ' columns)') -ForegroundColor DarkGray
    }
    if ($sample.Rows.Count -gt 0) {
        $sample.Rows | Select-Object -Property $showCols | Format-Table -AutoSize | Out-String -Width 300 | Write-Host
    }
    Add-Result 'sample rows' 'PASS' ([string]$sample.Rows.Count + ' row(s) fetched, ORDER BY ' + $(if ($orderBy) { 'primary key' } else { 'none (no PK)' }))

    # ----------------------------------------------------------------------
    Write-Section '5. validateValue() compatibility (opt item A2)'
    # source: SheetDemoForTable.js -> function validateValue(dataType, value)
    #   A2 fix: the type list is now a whitelist and anything outside it is
    #           passed through (no more "throw new Error('Unsupported data type')").
    #           char / nchar are no longer forced to length == 1: the length
    #           check is done by charLimitOf(dataType, DataLength) in characters.
    #   text / ntext / xml are treated as unbounded (LOB).
    $support = @{
        'int'              = 'int'
        'smallint'         = 'int'
        'tinyint'          = 'int'
        'bigint'           = 'int'
        'float'            = 'number'
        'real'             = 'number'
        'decimal'          = 'number'
        'numeric'          = 'number'
        'money'            = 'number'
        'smallmoney'       = 'number'
        'varchar'          = 'text'
        'nvarchar'         = 'text'
        'char'             = 'text'
        'nchar'            = 'text'
        'text'             = 'text'
        'ntext'            = 'text'
        'xml'              = 'text'
        'datetime'         = 'date'
        'datetime2'        = 'date'
        'smalldatetime'    = 'date'
        'date'             = 'date'
        'time'             = 'date'
        'datetimeoffset'   = 'date'
        'bit'              = 'bit'
        'uniqueidentifier' = 'guid'
        'binary'           = 'binary'
        'varbinary'        = 'binary'
        'image'            = 'binary'
    }

    $unsupported = New-Object System.Collections.Generic.List[string]
    $lenOne = New-Object System.Collections.Generic.List[string]
    $compat = New-Object System.Collections.Generic.List[object]
    foreach ($col in $columns) {
        # list types outside the whitelist are NOT an error any more: validateValue()
        # returns true for them (the database gives the real error).
        $mode = $support[$col.DataType]
        $verdict = if ($null -eq $mode) { 'PASS-THROUGH' } else { 'OK' }
        if ($verdict -eq 'PASS-THROUGH') { $unsupported.Add($col.ColumnName + '(' + $col.DataType + ')') }
        $compat.Add([pscustomobject]@{
                ColumnName = $col.ColumnName
                DataType   = $col.DataType
                Validate   = $verdict
            }) | Out-Null
    }
    $compat | Format-Table -AutoSize | Out-String -Width 200 | Write-Host

    if ($unsupported.Count -eq 0) {
        Add-Result 'validateValue compatibility' 'PASS' 'all column types are handled by validateValue()'
    } else {
        Add-Result 'validateValue compatibility' 'INFO' ($unsupported.Count.ToString() + ' column type(s) are outside the whitelist and are passed through (no exception, the DB rejects bad values): ' + ($unsupported -join ', '))
    }
    if ($lenOne.Count -gt 0) {
        Add-Result 'char/nchar length rule' 'WARN' ('validateValue still requires length == 1 for: ' + ($lenOne -join ', '))
    }

    # ----------------------------------------------------------------------
    Write-Section '6. insert / update risk'
    $identityCols = @($columns | Where-Object { $_.IsIdentity })
    $computedCols = @($columns | Where-Object { $_.IsComputed })
    $rowVersionCols = @($columns | Where-Object { $_.IsRowVersion })
    $notNullNoDefault = @($columns | Where-Object { -not $_.IsNullable -and -not $_.HasDefault -and -not $_.IsIdentity -and -not $_.IsComputed -and -not $_.IsRowVersion })

    if ($identityCols.Count -gt 0) {
        Add-Result 'identity column' 'INFO' (((($identityCols | ForEach-Object { $_.ColumnName }) -join ', ')) + ' : editing it in the sheet makes UPDATE fail (IDENTITY_INSERT is off).')
    }
    if ($computedCols.Count -gt 0) {
        Add-Result 'computed column' 'WARN' (((($computedCols | ForEach-Object { $_.ColumnName }) -join ', ')) + ' : cannot be updated, the page still lets the user type in it.')
    }
    if ($rowVersionCols.Count -gt 0) {
        Add-Result 'rowversion column' 'WARN' (((($rowVersionCols | ForEach-Object { $_.ColumnName }) -join ', ')) + ' : read-only, must not be sent back to UPDATE.')
    }
    if ($notNullNoDefault.Count -gt 0) {
        Add-Result 'NOT NULL without default' 'WARN' (((($notNullNoDefault | ForEach-Object { $_.ColumnName }) -join ', ')) + ' : an empty new row (button "Add blank row") cannot be saved unless these are filled in.')
    } else {
        Add-Result 'NOT NULL without default' 'PASS' 'every required column has a default value or is generated'
    }
    if ($columns.Count -gt 40) {
        Add-Result 'very wide table' 'WARN' ([string]$columns.Count + ' columns: the page creates 8 event listeners per cell (优化点 B1), rendering will be slow.')
    }

    # ----------------------------------------------------------------------
    Write-Section '7. write permission (-CheckWrite)'
    if (-not $CheckWrite) {
        Add-Result 'UPDATE permission' 'SKIP' 'not requested. Re-run with -CheckWrite (the transaction is always rolled back).'
    } else {
        $candidate = $columns | Where-Object {
            (-not $_.IsPrimaryKey) -and (-not $_.IsComputed) -and (-not $_.IsIdentity) -and (-not $_.IsRowVersion) -and
            ($_.DataType -notin @('text', 'ntext', 'image', 'xml', 'geography', 'geometry', 'hierarchyid', 'sql_variant'))
        } | Select-Object -First 1

        if (-not $candidate) {
            Add-Result 'UPDATE permission' 'SKIP' 'no column suitable for a harmless self-assignment UPDATE.'
        } else {
            $quotedCol = Get-ColumnQuoted $candidate.ColumnName
            $tran = $conn.BeginTransaction()
            try {
                $cmd = $conn.CreateCommand()
                $cmd.Transaction = $tran
                $cmd.CommandTimeout = $script:QueryTimeout
                $cmd.CommandText = 'UPDATE TOP (1) ' + $quotedTable + ' SET ' + $quotedCol + ' = ' + $quotedCol
                $affected = $cmd.ExecuteNonQuery()
                $cmd.Dispose()
                Add-Result 'UPDATE permission' 'PASS' ('column=' + $candidate.ColumnName + ', affected rows=' + $affected + ' (rolled back)')
            } catch {
                Add-Result 'UPDATE permission' 'FAIL' ($_.Exception.Message + ' -> the [Update] button will fail as well.')
            } finally {
                try { $tran.Rollback() } catch { }
                try { $tran.Dispose() } catch { }
            }
        }
    }

    # ----------------------------------------------------------------------
    Write-Section '8. sample JSON export (-AsJson)'
    if (-not $AsJson) {
        Add-Result 'json export' 'SKIP' 'not requested. Re-run with -AsJson to dump Table0 / Table1 / Table2.'
    } else {
        $table0 = @()
        foreach ($col in $columns) {
            $table0 += [pscustomobject]@{
                ColumnName   = $col.ColumnName
                IsPrimaryKey = $col.IsPrimaryKey
                DataType     = $col.DataType
                DataLength   = $col.DataLength
            }
        }
        $table1 = @()
        foreach ($dr in $sample.Rows) {
            $o = [ordered]@{}
            foreach ($cn in $sample.Columns) {
                $v = $dr[$cn.ColumnName]
                if ($v -is [System.DBNull]) { $o[$cn.ColumnName] = $null }
                elseif ($v -is [byte[]]) { $o[$cn.ColumnName] = [Convert]::ToBase64String($v) }
                elseif ($v -is [datetime]) { $o[$cn.ColumnName] = $v.ToString('yyyy-MM-dd HH:mm:ss') }
                else { $o[$cn.ColumnName] = $v }
            }
            $table1 += [pscustomobject]$o
        }
        $payload = [pscustomobject]@{
            DbKey     = 'sapfront_if_cooperation_39'
            TableName = $realTable
            Table0    = $table0
            Table1    = $table1
            Table2    = @([pscustomobject]@{ cnt = $totalRows })
        }
        $jsonPath = Join-Path $OutDir ($realTable + '_sample.json')
        $payload | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $jsonPath -Encoding UTF8
        Add-Result 'json export' 'PASS' $jsonPath
    }

} catch {
    $msg = $_.Exception.Message
    if ($_.Exception.GetType().FullName -eq 'System.Data.SqlClient.SqlException') { $msg = 'SqlException: ' + $msg }
    Add-Result 'unexpected error' 'FAIL' $msg
} finally {
    if ($conn) {
        try { $conn.Close() } catch { }
        try { $conn.Dispose() } catch { }
    }

    Write-Section 'SUMMARY'
    $pass = @($script:Results | Where-Object { $_.Status -eq 'PASS' }).Count
    $warn = @($script:Results | Where-Object { $_.Status -eq 'WARN' }).Count
    $fail = @($script:Results | Where-Object { $_.Status -eq 'FAIL' }).Count
    $info = @($script:Results | Where-Object { $_.Status -eq 'INFO' }).Count
    $skip = @($script:Results | Where-Object { $_.Status -eq 'SKIP' }).Count

    foreach ($res in $script:Results) {
        if ($res.Status -eq 'FAIL') { Write-Host ('  FAIL  ' + $res.Name + ' : ' + $res.Detail) -ForegroundColor Red }
        elseif ($res.Status -eq 'WARN') { Write-Host ('  WARN  ' + $res.Name + ' : ' + $res.Detail) -ForegroundColor Yellow }
    }

    Write-Host ''
    Write-Host ('  PASS={0}  WARN={1}  FAIL={2}  INFO={3}  SKIP={4}' -f $pass, $warn, $fail, $info, $skip) -ForegroundColor White
    $exitCode = if ($fail -gt 0) { 1 } else { 0 }
    if ($fail -gt 0) {
        Write-Host '  RESULT: FAILED' -ForegroundColor Red
    } elseif ($warn -gt 0) {
        Write-Host '  RESULT: OK with warnings (read the WARN lines before using this table)' -ForegroundColor Yellow
    } else {
        Write-Host '  RESULT: OK' -ForegroundColor Green
    }
}

exit $exitCode







