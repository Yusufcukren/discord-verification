export default async function handler(req, res) {
  const { code } = req.query;

  if (!code) {
    return res.status(400).send('Eksik yetki kodu.');
  }

  try {
    // 1. Discord'dan Access Token al
    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID,
        client_secret: process.env.DISCORD_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: process.env.REDIRECT_URI,
        scope: 'identify',
      }),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;

    if (!accessToken) {
      throw new Error('Token alınamadı: ' + JSON.stringify(tokenData));
    }

    // 2. Kullanıcı bilgilerini al
    const userRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const userData = await userRes.json();

    // 3. Bot API'ye rol vermesi için istek at
    const botRes = await fetch(`${process.env.BOT_API_URL}/give-role`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': process.env.INTERNAL_KEY,
      },
      body: JSON.stringify({
        userId: userData.id,
        guildId: process.env.GUILD_ID,
      }),
    });

    const botResult = await botRes.json();

    // 4. Kullanıcıya bilgi göster
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`
      <html>
        <head><title>Doğrulama Başarılı</title></head>
        <body style="background:#2b2d31; color:white; font-family:Arial; text-align:center; padding-top:50px;">
          <h1>✅ Doğrulama Tamam!</h1>
          <p>Discord'a dönebilirsin, rolün verildi.</p>
          <script>setTimeout(() => window.close(), 3000);</script>
        </body>
      </html>
    `);
  } catch (error) {
    console.error('Doğrulama hatası:', error);
    res.status(500).send('Bir hata oluştu. Lütfen tekrar dene.');
  }
}