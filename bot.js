const { Client, GatewayIntentBits, Events } = require('discord.js');
const express = require('express');
const axios = require('axios');

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers]
});

// --- BOT HAZIR OLUNCA ---
client.once(Events.ClientReady, (c) => {
  console.log(`✅ Bot hazır: ${c.user.tag}`);
});

// --- YENİ ÜYE KATILINCA DM GÖNDER ---
client.on(Events.GuildMemberAdd, async (member) => {
  // Buradaki linki daha sonra Vercel'den alacağın linkle değiştireceğiz.
  // Şimdilik boş bırak ya da kendin sonra gir.
  const verifyLink = `${process.env.SITE_URL}/api/verify`;
  
  try {
    await member.send(`🌙 Hoş geldin **${member.user.username}**!\nSunucuya erişmek için lütfen doğrulama bağlantısına tıkla:\n${verifyLink}`);
  } catch (err) {
    console.log(`${member.user.tag} kişisine DM gönderilemedi.`);
  }
});

// --- WEB API: Site buraya istek atacak ---
const app = express();
app.use(express.json());

app.post('/give-role', async (req, res) => {
  const { userId, guildId } = req.body;
  const authHeader = req.headers['authorization'];

  // Güvenlik: Sadece site bilebilir
  if (authHeader !== process.env.INTERNAL_KEY) {
    return res.status(403).json({ error: 'Yetkisiz erişim' });
  }

  try {
    const guild = client.guilds.cache.get(guildId);
    if (!guild) return res.status(404).json({ error: 'Sunucu bulunamadı' });

    const member = await guild.members.fetch(userId);
    
    // 🔴 BURAYI KENDİ ROL ID'N İLE DEĞİŞTİR 🔴
    const VERIFY_ROLE_ID = '123456789012345678'; 
    
    await member.roles.add(VERIFY_ROLE_ID);
    console.log(`✅ ${member.user.tag} doğrulandı, rol verildi.`);
    res.json({ success: true });

  } catch (error) {
    console.error('Rol verme hatası:', error);
    res.status(500).json({ error: 'Rol verilemedi, bot yetkilerini kontrol et.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🌐 Bot API ${PORT} portunda dinleniyor`));

client.login(process.env.DISCORD_TOKEN);