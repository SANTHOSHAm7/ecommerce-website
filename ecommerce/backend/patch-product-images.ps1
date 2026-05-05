$ErrorActionPreference = 'Stop'
$targets = @{
  'Coffee Mug' = 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=900&q=80'
  'Wireless Charger' = 'https://images.unsplash.com/photo-1616353071851-226f0cd0b8d6?auto=format&fit=crop&w=900&q=80'
  'Desk Lamp' = 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80'
  'Smart Watch' = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80'
}

$products = Invoke-RestMethod http://localhost:5000/products -TimeoutSec 10
foreach ($kv in $targets.GetEnumerator()) {
  $name = $kv.Key
  $url  = $kv.Value
  $rows = @($products | Where-Object { $_.name -eq $name })
  foreach ($p in $rows) {
    try {
      Invoke-RestMethod -Method Patch -Uri ("http://localhost:5000/products/{0}" -f $p._id) -ContentType 'application/json' -Body (@{ image = $url } | ConvertTo-Json -Compress) | Out-Null
    } catch {
      Write-Host ("PATCH failed for {0} ({1}): {2}" -f $name, $p._id, $_.Exception.Message)
    }
  }
}

$products2 = Invoke-RestMethod http://localhost:5000/products -TimeoutSec 10
$verify = foreach ($kv in $targets.GetEnumerator()) {
  $name = $kv.Key
  $url  = $kv.Value
  $rows = @($products2 | Where-Object { $_.name -eq $name } | Select-Object -First 3 name,image,_id)
  [pscustomobject]@{ name = $name; count = (@($products2 | Where-Object { $_.name -eq $name })).Count; sample = $rows; expected = $url }
}
$verify | ConvertTo-Json -Compress -Depth 6
