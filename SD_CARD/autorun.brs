' ══════════════════════════════════════════════
' DS CMS BrightSign Player
' ══════════════════════════════════════════════
Sub Main()
    ' Read token from token.txt on SD card
    tokenFile = CreateObject("roFileSystem")
    token = ""
    
    if tokenFile.Exists("SD:/token.txt") then
        ba = CreateObject("roByteArray")
        ba.ReadFile("SD:/token.txt")
        token = ba.ToAsciiString().Trim()
    end if
    
    if token = "" then
        token = "bs-REPLACE_WITH_TOKEN"
    end if

    mp = CreateObject("roMessagePort")
    
    ' Launch HTML player with token
    config = CreateObject("roAssociativeArray")
    config.url = "file:///SD:/index.html?token=" + token
    config.nodejs_enabled = true
    config.inspector_server_enabled = false
    
    w = CreateObject("roHtmlWidget", CreateObject("roRectangle", 0, 0, 1920, 1080), config)
    w.SetPort(mp)
    w.Show()
    
    ' Keep alive
    While True
        msg = Wait(0, mp)
    End While
End Sub
