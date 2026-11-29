const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');
const { normalizeEmbedColor } = require('../utils/embedBranding');

const MAX_SUGGESTION_LENGTH = 3000;

function ensureSuggestionStore(globalData, guildId) {
  if (!globalData.servidores) globalData.servidores = {};
  if (!globalData.servidores[guildId]) {
      globalData.servidores[guildId] = { config: { canalId: null }, sugerencias: [] };
  }

  const serverData = globalData.servidores[guildId];
  if (!serverData.config || typeof serverData.config !== 'object') serverData.config = { canalId: null };
  if (!Array.isArray(serverData.sugerencias)) serverData.sugerencias = [];
  return serverData;
}

async function getSuggestionChannel(guild, channelId) {
  if (!channelId) return null;
  const channel = await guild.channels.fetch(channelId).catch(() => null);
  if (!channel || channel.guildId !== guild.id || !channel.isTextBased()) return null;
  return channel;
}

module.exports = async function manejarSugerencia(interaction, client, globalData, saveData) {
  try {
      if (!interaction.inGuild()) {
          return interaction.reply({ content: '❌ Las sugerencias solo se pueden enviar dentro de un servidor.', ephemeral: true });
      }

      const guild = interaction.guild;
      const member = interaction.member;
      const textoOriginal = interaction.isModalSubmit()
          ? interaction.fields.getTextInputValue('sugerencia_texto')
          : interaction.options.getString('texto');
      const texto = String(textoOriginal || '').trim();

      if (!texto) return interaction.reply({ content: '❌ Escribe una sugerencia antes de enviarla.', ephemeral: true });
      if (texto.length > MAX_SUGGESTION_LENGTH) {
          return interaction.reply({ content: `❌ La sugerencia no puede superar ${MAX_SUGGESTION_LENGTH} caracteres.`, ephemeral: true });
      }

      const serverData = ensureSuggestionStore(globalData, guild.id);
      const channel = await getSuggestionChannel(guild, serverData.config.canalId);
      if (!channel) {
          return interaction.reply({
              content: '❌ No hay un canal de sugerencias válido configurado. Pide a un administrador que lo revise.',
              ephemeral: true
          });
      }

      await interaction.deferReply({ ephemeral: true });

      const profile = serverData.perfil && typeof serverData.perfil === 'object'
          ? serverData.perfil
          : {};
      const footerText = String(profile.embedFooter || 'LegadoMC Network').trim();
      const footerIcon = String(profile.embedFooterIcon || '').trim();
      const footerOptions = { text: `${footerText} • ID: ${interaction.user.id}`.slice(0, 2048) };
      if (/^https:\/\/[^\s]+$/i.test(footerIcon)) footerOptions.iconURL = footerIcon;
      const embed = new EmbedBuilder()
          .setTitle('💡 Nueva sugerencia')
          .setDescription(`**Sugerencia:**\n${texto}`)
          .setAuthor({ name: member.displayName, iconURL: member.displayAvatarURL({ size: 128 }) })
          .addFields(
              { name: '👤 Autor', value: `<@${interaction.user.id}>`, inline: true },
              { name: '⏳ Estado', value: '🔘 Pendiente', inline: true },
              { name: '📊 Votos', value: '👍 **0** | 👎 **0**', inline: true }
          )
          .setColor(normalizeEmbedColor(profile.embedColor))
          .setFooter(footerOptions)
          .setTimestamp();

      const message = await channel.send({
          embeds: [embed],
          allowedMentions: { parse: [] }
      });

      // Estos IDs se mantienen iguales a los que index.js ya procesa.
      const buttons = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId(`adm_${message.id}`).setEmoji('✍️').setStyle(ButtonStyle.Secondary),
          new ButtonBuilder().setCustomId(`vlist_${message.id}`).setEmoji('📊').setStyle(ButtonStyle.Secondary),
          new ButtonBuilder().setCustomId(`voto_si_${message.id}`).setEmoji('👍').setStyle(ButtonStyle.Success),
          new ButtonBuilder().setCustomId(`voto_no_${message.id}`).setEmoji('👎').setStyle(ButtonStyle.Danger)
      );
      await message.edit({ components: [buttons] });

      const thread = await message.startThread({
          name: `Debate: ${member.displayName}`.slice(0, 100),
          autoArchiveDuration: 1440
      }).catch(error => {
          console.warn(`[SUGERENCIAS] No se pudo crear el hilo: ${error.message}`);
          return null;
      });

      if (thread) {
          await thread.send({
              content: `¡Hola <@${interaction.user.id}>! Aquí se debatirá tu propuesta con la comunidad. 🗨️`,
              allowedMentions: { users: [interaction.user.id], roles: [], parse: [] }
          }).catch(error => console.warn(`[SUGERENCIAS] No se pudo enviar el saludo del hilo: ${error.message}`));
      }

      serverData.sugerencias.push({
          mensajeId: message.id,
          canalId: channel.id,
          autorId: interaction.user.id,
          hiloId: thread?.id || null,
          votosPos: [],
          votosNeg: []
      });
      saveData();

      return interaction.editReply('✅ Tu sugerencia fue enviada y el debate comenzó.');
  } catch (error) {
      console.error('[SUGERENCIAS] Error al enviar sugerencia:', error);
      const response = { content: '❌ Ocurrió un error al enviar la sugerencia. Inténtalo de nuevo.', ephemeral: true };
      if (interaction.deferred || interaction.replied) return interaction.editReply(response).catch(() => null);
      return interaction.reply(response).catch(() => null);
  }
};
