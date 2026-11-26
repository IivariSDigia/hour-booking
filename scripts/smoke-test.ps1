[CmdletBinding()]
param(
    [string]$BackendBaseUrl = 'http://localhost:8080',
    [string]$FrontendBaseUrl = 'http://localhost:4200'
)

$ErrorActionPreference = 'Stop'
$script:FailureCount = 0
$script:CreatedEntryIds = [System.Collections.Generic.List[long]]::new()
$script:AllCreatedEntryIds = [System.Collections.Generic.List[long]]::new()
$script:ProjectsSnapshot = @()
$script:InitialRangeEntries = @()
$script:BaselineCaptured = $false
$script:TestStartDate = $null
$script:TestEndDate = $null
$script:CleanupStartDate = $null
$script:CleanupEndDate = $null
$script:SelectedProjectId = $null
$script:FirstEntry = $null
$script:SecondEntry = $null
$script:EndDateEntry = $null
$script:OutsideBeforeEntry = $null
$script:OutsideAfterEntry = $null

function Assert-True {
    param(
        [bool]$Condition,
        [string]$Message
    )

    if (-not $Condition) {
        throw $Message
    }
}

function Get-ApiUri {
    param(
        [string]$BaseUrl,
        [string]$Path
    )

    return $BaseUrl.TrimEnd('/') + $Path
}

function Get-RestCollection {
    param([string]$Uri)

    $response = Invoke-RestMethod -Uri $Uri -Method Get
    if ($null -eq $response) {
        return ,@()
    }
    if ($response -is [System.Array]) {
        return ,$response
    }

    return ,@($response)
}

function Get-HourEntries {
    param(
        [string]$BaseUrl,
        [string]$StartDate,
        [string]$EndDate
    )

    $uri = Get-ApiUri -BaseUrl $BaseUrl -Path (
        '/api/hour-entries?startDate={0}&endDate={1}' -f $StartDate, $EndDate
    )
    $response = Invoke-RestMethod -Uri $uri -Method Get
    if ($null -eq $response) {
        return ,@()
    }
    if ($response -is [System.Array]) {
        return ,$response
    }

    return ,@($response)
}

function Get-ResponseStatusCode {
    param([System.Management.Automation.ErrorRecord]$ErrorRecord)

    $response = $ErrorRecord.Exception.Response
    if ($null -eq $response) {
        return -1
    }

    try {
        return [int]$response.StatusCode
    }
    catch {
        return -1
    }
}

function New-SmokeEntry {
    param(
        [long]$ProjectId,
        [string]$WorkDate,
        [int]$DurationMinutes
    )

    $body = @{
        projectId = $ProjectId
        workDate = $WorkDate
        durationMinutes = $DurationMinutes
    } | ConvertTo-Json -Compress

    $response = Invoke-WebRequest `
        -Uri (Get-ApiUri -BaseUrl $BackendBaseUrl -Path '/api/hour-entries') `
        -Method Post `
        -ContentType 'application/json' `
        -Body $body `
        -UseBasicParsing

    $entry = $response.Content | ConvertFrom-Json
    if ($null -ne $entry.id) {
        $entryId = [long]$entry.id
        [void]$script:CreatedEntryIds.Add($entryId)
        [void]$script:AllCreatedEntryIds.Add($entryId)
    }

    Assert-True ([int]$response.StatusCode -eq 201) (
        "Expected HTTP 201 when registering hours, received HTTP $([int]$response.StatusCode)."
    )
    Assert-True ($null -ne $entry.id) 'The registration response did not contain an entry ID.'
    return $entry
}

function Remove-SmokeEntry {
    param([long]$EntryId)

    $response = Invoke-WebRequest `
        -Uri (Get-ApiUri -BaseUrl $BackendBaseUrl -Path "/api/hour-entries/$EntryId") `
        -Method Delete `
        -UseBasicParsing

    Assert-True ([int]$response.StatusCode -eq 204) (
        "Expected HTTP 204 when deleting entry $EntryId, received HTTP $([int]$response.StatusCode)."
    )
    [void]$script:CreatedEntryIds.Remove($EntryId)
}

function Invoke-Scenario {
    param(
        [string]$Name,
        [scriptblock]$Action
    )

    try {
        $result = & $Action
        Write-Host "[PASS] $Name" -ForegroundColor Green
        return $result
    }
    catch {
        $script:FailureCount++
        Write-Host "[FAIL] $Name - $($_.Exception.Message)" -ForegroundColor Red
        return $null
    }
}

try {
    $null = Invoke-Scenario 'Retrieve predefined projects from the backend' {
        $uri = Get-ApiUri -BaseUrl $BackendBaseUrl -Path '/api/projects'
        $script:ProjectsSnapshot = Get-RestCollection -Uri $uri
        Assert-True ($script:ProjectsSnapshot.Count -gt 0) 'The projects response was empty.'

        $projectNames = @($script:ProjectsSnapshot | ForEach-Object { $_.name })
        foreach ($expectedName in @('Internal', 'Project A', 'Project B')) {
            Assert-True ($projectNames -contains $expectedName) (
                "The predefined project '$expectedName' was not returned."
            )
        }
    }

    $null = Invoke-Scenario 'Projects are returned in ascending name order' {
        Assert-True ($script:ProjectsSnapshot.Count -gt 0) 'Project retrieval did not succeed.'
        for ($index = 1; $index -lt $script:ProjectsSnapshot.Count; $index++) {
            $comparison = [string]::Compare(
                [string]$script:ProjectsSnapshot[$index - 1].name,
                [string]$script:ProjectsSnapshot[$index].name,
                [System.StringComparison]::OrdinalIgnoreCase
            )
            Assert-True ($comparison -le 0) 'Projects were not ordered by name.'
        }
    }

    $null = Invoke-Scenario 'Capture existing entries without modifying them' {
        Assert-True ($script:ProjectsSnapshot.Count -gt 0) 'Project retrieval did not succeed.'
        $script:TestStartDate = [DateTime]::Today.ToString(
            'yyyy-MM-dd',
            [System.Globalization.CultureInfo]::InvariantCulture
        )
        $script:TestEndDate = [DateTime]::Today.AddDays(1).ToString(
            'yyyy-MM-dd',
            [System.Globalization.CultureInfo]::InvariantCulture
        )
        $script:CleanupStartDate = [DateTime]::Today.AddDays(-1).ToString(
            'yyyy-MM-dd',
            [System.Globalization.CultureInfo]::InvariantCulture
        )
        $script:CleanupEndDate = [DateTime]::Today.AddDays(2).ToString(
            'yyyy-MM-dd',
            [System.Globalization.CultureInfo]::InvariantCulture
        )
        $script:SelectedProjectId = [long]$script:ProjectsSnapshot[0].id
        $script:InitialRangeEntries = Get-HourEntries `
            -BaseUrl $BackendBaseUrl `
            -StartDate $script:TestStartDate `
            -EndDate $script:TestEndDate
        $script:BaselineCaptured = $true
    }

    $script:FirstEntry = Invoke-Scenario 'Register an hour entry and receive HTTP 201' {
        Assert-True $script:BaselineCaptured (
            'Prerequisite failed: initial project and entry baseline capture did not complete.'
        )
        Assert-True ($null -ne $script:SelectedProjectId) 'No project ID was retrieved.'
        $entry = New-SmokeEntry `
            -ProjectId $script:SelectedProjectId `
            -WorkDate $script:TestStartDate `
            -DurationMinutes 73
        Assert-True ([long]$entry.projectId -eq $script:SelectedProjectId) (
            'The created entry returned a different project ID.'
        )
        Assert-True ([string]$entry.workDate -eq $script:TestStartDate) (
            'The created entry returned a different work date.'
        )
        Assert-True ([int]$entry.durationMinutes -eq 73) (
            'The created entry returned a different duration.'
        )
        return $entry
    }

    $null = Invoke-Scenario 'Retrieve the created hour entry' {
        Assert-True ($null -ne $script:FirstEntry) 'Hour entry registration did not succeed.'
        Assert-True $script:BaselineCaptured (
            'Prerequisite failed: initial project and entry baseline capture did not complete.'
        )
        $entries = Get-HourEntries `
            -BaseUrl $BackendBaseUrl `
            -StartDate $script:TestStartDate `
            -EndDate $script:TestStartDate
        $created = @($entries | Where-Object { [long]$_.id -eq [long]$script:FirstEntry.id })
        Assert-True ($created.Count -eq 1) 'The created entry was not returned by the API.'
        Assert-True ([long]$created[0].projectId -eq $script:SelectedProjectId) (
            'The retrieved entry has an unexpected project ID.'
        )
        Assert-True ([string]$created[0].workDate -eq $script:TestStartDate) (
            'The retrieved entry has an unexpected work date.'
        )
        Assert-True ([int]$created[0].durationMinutes -eq 73) (
            'The retrieved entry has an unexpected duration.'
        )
    }

    $null = Invoke-Scenario 'Include both date-range boundaries and multiple same-day entries' {
        Assert-True $script:BaselineCaptured (
            'Prerequisite failed: initial project and entry baseline capture did not complete.'
        )
        Assert-True ($null -ne $script:FirstEntry) 'Initial hour entry registration did not succeed.'
        $script:SecondEntry = New-SmokeEntry `
            -ProjectId $script:SelectedProjectId `
            -WorkDate $script:TestStartDate `
            -DurationMinutes 47
        $script:EndDateEntry = New-SmokeEntry `
            -ProjectId $script:SelectedProjectId `
            -WorkDate $script:TestEndDate `
            -DurationMinutes 29
        $beforeDate = ([DateTime]::ParseExact(
            $script:TestStartDate,
            'yyyy-MM-dd',
            [System.Globalization.CultureInfo]::InvariantCulture
        )).AddDays(-1).ToString('yyyy-MM-dd', [System.Globalization.CultureInfo]::InvariantCulture)
        $afterDate = ([DateTime]::ParseExact(
            $script:TestEndDate,
            'yyyy-MM-dd',
            [System.Globalization.CultureInfo]::InvariantCulture
        )).AddDays(1).ToString('yyyy-MM-dd', [System.Globalization.CultureInfo]::InvariantCulture)
        $script:OutsideBeforeEntry = New-SmokeEntry `
            -ProjectId $script:SelectedProjectId `
            -WorkDate $beforeDate `
            -DurationMinutes 11
        $script:OutsideAfterEntry = New-SmokeEntry `
            -ProjectId $script:SelectedProjectId `
            -WorkDate $afterDate `
            -DurationMinutes 13

        $entries = Get-HourEntries `
            -BaseUrl $BackendBaseUrl `
            -StartDate $script:TestStartDate `
            -EndDate $script:TestEndDate
        $returnedIds = @($entries | ForEach-Object { [long]$_.id })
        Assert-True ($returnedIds -contains [long]$script:FirstEntry.id) (
            'The start-date boundary entry was excluded.'
        )
        Assert-True ($returnedIds -contains [long]$script:SecondEntry.id) (
            'A second entry on the start date was excluded.'
        )
        Assert-True ($returnedIds -contains [long]$script:EndDateEntry.id) (
            'The end-date boundary entry was excluded.'
        )
        Assert-True ($returnedIds -notcontains [long]$script:OutsideBeforeEntry.id) (
            'An entry before the start date was included.'
        )
        Assert-True ($returnedIds -notcontains [long]$script:OutsideAfterEntry.id) (
            'An entry after the end date was included.'
        )

        $startDayEntries = Get-HourEntries `
            -BaseUrl $BackendBaseUrl `
            -StartDate $script:TestStartDate `
            -EndDate $script:TestStartDate
        $sameProjectAndDate = @(
            $startDayEntries | Where-Object {
                [long]$_.projectId -eq $script:SelectedProjectId -and
                [string]$_.workDate -eq $script:TestStartDate -and
                (
                    [long]$_.id -eq [long]$script:FirstEntry.id -or
                    [long]$_.id -eq [long]$script:SecondEntry.id
                )
            }
        )
        Assert-True ($sameProjectAndDate.Count -eq 2) (
            'Multiple entries for the same project and date were not preserved.'
        )
    }

    $null = Invoke-Scenario 'Reject invalid hour-entry registration with HTTP 400' {
        Assert-True $script:BaselineCaptured (
            'Prerequisite failed: initial project and entry baseline capture did not complete.'
        )
        $body = @{
            projectId = $script:SelectedProjectId
            workDate = $script:TestStartDate
            durationMinutes = 0
        } | ConvertTo-Json -Compress

        try {
            $response = Invoke-WebRequest `
                -Uri (Get-ApiUri -BaseUrl $BackendBaseUrl -Path '/api/hour-entries') `
                -Method Post `
                -ContentType 'application/json' `
                -Body $body `
                -UseBasicParsing
            $statusCode = [int]$response.StatusCode
        }
        catch {
            $statusCode = Get-ResponseStatusCode -ErrorRecord $_
        }

        Assert-True ($statusCode -eq 400) (
            "Expected HTTP 400 for a zero-duration entry, received HTTP $statusCode."
        )
    }

    $null = Invoke-Scenario 'Return HTTP 404 when registering against an unknown project' {
        Assert-True $script:BaselineCaptured (
            'Prerequisite failed: initial project and entry baseline capture did not complete.'
        )
        $body = @{
            projectId = [long]::MaxValue
            workDate = $script:TestStartDate
            durationMinutes = 60
        } | ConvertTo-Json -Compress

        try {
            $response = Invoke-WebRequest `
                -Uri (Get-ApiUri -BaseUrl $BackendBaseUrl -Path '/api/hour-entries') `
                -Method Post `
                -ContentType 'application/json' `
                -Body $body `
                -UseBasicParsing
            $statusCode = [int]$response.StatusCode
        }
        catch {
            $statusCode = Get-ResponseStatusCode -ErrorRecord $_
        }

        Assert-True ($statusCode -eq 404) (
            "Expected HTTP 404 for an unknown project, received HTTP $statusCode."
        )
    }

    $null = Invoke-Scenario 'Delete only the selected entry and receive HTTP 204' {
        Assert-True ($null -ne $script:FirstEntry) 'No created entry is available to delete.'
        Remove-SmokeEntry -EntryId ([long]$script:FirstEntry.id)

        $entries = Get-HourEntries `
            -BaseUrl $BackendBaseUrl `
            -StartDate $script:TestStartDate `
            -EndDate $script:TestStartDate
        $remainingPeer = @(
            $entries | Where-Object { [long]$_.id -eq [long]$script:SecondEntry.id }
        )
        $deletedEntry = @(
            $entries | Where-Object { [long]$_.id -eq [long]$script:FirstEntry.id }
        )
        Assert-True ($remainingPeer.Count -eq 1) (
            'Deleting one entry also removed its same-project, same-date peer.'
        )
        Assert-True ($deletedEntry.Count -eq 0) 'The deleted entry was still returned by the API.'
    }

    $null = Invoke-Scenario 'Return HTTP 404 when deleting a nonexistent entry' {
        try {
            $response = Invoke-WebRequest `
                -Uri (Get-ApiUri -BaseUrl $BackendBaseUrl -Path (
                    '/api/hour-entries/{0}' -f [long]::MaxValue
                )) `
                -Method Delete `
                -UseBasicParsing
            $statusCode = [int]$response.StatusCode
        }
        catch {
            $statusCode = Get-ResponseStatusCode -ErrorRecord $_
        }

        Assert-True ($statusCode -eq 404) (
            "Expected HTTP 404 when deleting a nonexistent entry, received HTTP $statusCode."
        )
    }

    $null = Invoke-Scenario 'Preserve unrelated entries and all projects' {
        Assert-True $script:BaselineCaptured (
            'Prerequisite failed: initial project and entry baseline capture did not complete.'
        )
        $entries = Get-HourEntries `
            -BaseUrl $BackendBaseUrl `
            -StartDate $script:TestStartDate `
            -EndDate $script:TestEndDate
        foreach ($existing in $script:InitialRangeEntries) {
            $preserved = @(
                $entries | Where-Object { [long]$_.id -eq [long]$existing.id }
            )
            Assert-True ($preserved.Count -eq 1) (
                "Pre-existing hour entry $($existing.id) was not preserved."
            )
            Assert-True (
                [long]$preserved[0].projectId -eq [long]$existing.projectId -and
                [string]$preserved[0].workDate -eq [string]$existing.workDate -and
                [int]$preserved[0].durationMinutes -eq [int]$existing.durationMinutes
            ) "Pre-existing hour entry $($existing.id) was changed."
        }

        $projects = Get-RestCollection -Uri (
            Get-ApiUri -BaseUrl $BackendBaseUrl -Path '/api/projects'
        )
        Assert-True ($projects.Count -eq $script:ProjectsSnapshot.Count) (
            'The project list changed during the smoke test.'
        )
        foreach ($project in $script:ProjectsSnapshot) {
            $preservedProject = @(
                $projects | Where-Object { [long]$_.id -eq [long]$project.id }
            )
            Assert-True (
                $preservedProject.Count -eq 1 -and
                [string]$preservedProject[0].name -eq [string]$project.name
            ) "Project $($project.id) was missing or changed."
        }
    }

    $null = Invoke-Scenario 'Retrieve projects through the Angular development proxy' {
        Assert-True ($script:ProjectsSnapshot.Count -gt 0) (
            'Prerequisite failed: predefined project retrieval did not complete.'
        )
        $proxyProjects = Get-RestCollection -Uri (
            Get-ApiUri -BaseUrl $FrontendBaseUrl -Path '/api/projects'
        )
        Assert-True ($proxyProjects.Count -eq $script:ProjectsSnapshot.Count) (
            'The proxy returned a different number of projects than the backend.'
        )
        for ($index = 0; $index -lt $script:ProjectsSnapshot.Count; $index++) {
            Assert-True (
                [long]$proxyProjects[$index].id -eq [long]$script:ProjectsSnapshot[$index].id -and
                [string]$proxyProjects[$index].name -eq [string]$script:ProjectsSnapshot[$index].name
            ) 'The proxy project response did not match the backend response.'
        }
    }
}
catch {
    $script:FailureCount++
    Write-Host "[FAIL] Smoke test execution - $($_.Exception.Message)" -ForegroundColor Red
}
finally {
    foreach ($entryId in @($script:CreatedEntryIds.ToArray())) {
        try {
            Remove-SmokeEntry -EntryId $entryId
            Write-Host "[PASS] Clean up created entry $entryId" -ForegroundColor Green
        }
        catch {
            $script:FailureCount++
            Write-Host "[FAIL] Clean up created entry $entryId - $($_.Exception.Message)" -ForegroundColor Red
        }
    }

    if ($script:BaselineCaptured) {
        $null = Invoke-Scenario 'Verify pre-existing entries and projects remain after cleanup' {
            $entries = Get-HourEntries `
                -BaseUrl $BackendBaseUrl `
                -StartDate $script:CleanupStartDate `
                -EndDate $script:CleanupEndDate
            foreach ($entryId in $script:AllCreatedEntryIds) {
                $remainingCreatedEntry = @(
                    $entries | Where-Object { [long]$_.id -eq $entryId }
                )
                Assert-True ($remainingCreatedEntry.Count -eq 0) (
                    "Smoke-test entry $entryId remained after cleanup."
                )
            }

            foreach ($existing in $script:InitialRangeEntries) {
                $preserved = @(
                    $entries | Where-Object { [long]$_.id -eq [long]$existing.id }
                )
                Assert-True ($preserved.Count -eq 1) (
                    "Pre-existing hour entry $($existing.id) was not preserved after cleanup."
                )
            }

            $projects = Get-RestCollection -Uri (
                Get-ApiUri -BaseUrl $BackendBaseUrl -Path '/api/projects'
            )
            Assert-True ($projects.Count -eq $script:ProjectsSnapshot.Count) (
                'The project list changed after smoke-test cleanup.'
            )
        }
    } else {
        $script:FailureCount++
        Write-Host (
            '[FAIL] Verify pre-existing entries and projects remain after cleanup - skipped because the initial baseline capture did not complete.'
        ) -ForegroundColor Red
    }
}

if ($script:FailureCount -gt 0) {
    Write-Host "Smoke test completed with $script:FailureCount failure(s)." -ForegroundColor Red
    exit 1
}

Write-Host 'Smoke test completed successfully.' -ForegroundColor Green
exit 0
