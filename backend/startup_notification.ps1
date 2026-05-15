# --- CONFIGURATION (Using your EmailJS credentials) ---
$ServiceId = "service_7sccmcn"
$TemplateId = "template_60zecny"
$PublicKey = "dz6FFIqFvfdALkAyL"

# --- SCRIPT LOGIC ---
$Body = @{
    service_id = $ServiceId
    template_id = $TemplateId
    user_id = $PublicKey
    template_params = @{
        title = "Team AI_proctor Security Alert"
        name = "AI_Proctor_Monitor"
        email = "gouse.jamadar07@gmail.com"
        time = "$(Get-Date -Format 'MMMM dd, yyyy HH:mm:ss')"
        message = "System access granted. Team AI_proctor monitoring is now active for this secure session."
    }
} | ConvertTo-Json

try {
    Invoke-RestMethod -Uri "https://api.emailjs.com/api/v1.0/email/send" `
                      -Method Post `
                      -ContentType "application/json" `
                      -Body $Body
    Write-Host "SentinelAI Notification sent successfully!"
}
catch {
    Write-Host "Failed to send via EmailJS: $($_.Exception.Message)"
}
