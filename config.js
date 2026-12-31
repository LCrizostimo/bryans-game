/**
 * ===========================================================
 * CONFIGURAÇÃO FÁCIL DO JOGO — PERSONALIZE AQUI!
 * ===========================================================
 * Basta editar os textos e colocar seus arquivos na pasta "assets/":
 *  - Foto final:  assets/final-foto.jpg  (ou .png, basta ajustar abaixo)
 *  - Áudio final: assets/final-audio.mp3 (ou .m4a / .ogg / .wav)
 */

window.GAME_CONFIG = {
  // Título exibido na aba/fallback
  gameTitle: "BRYAN'S GAME",
  gameSubtitle: "OPERAÇÃO ÔMEGA",

  // Configuração da tela final (após derrotar o 5º boss)
  finalReward: {
    badge: "MISSÃO CUMPRIDA",
    title: "Você venceu o Imperador Ômega!",
    // Edite a mensagem abaixo do jeito que quiser. Use \n para pular linha.
    message: "Parabéns, bebê Bryan! Você é incrível. Papai te ama muito.",
    signature: "— Com carinho, Papai",

    // Caminho da sua foto (coloque o arquivo dentro da pasta foto/ ou assets/)
    photoPath: "foto/Gemini_Generated_Image_96cefc7c6b245554.jpeg",
    photoAlt: "Foto especial de vitória",

    // Caminho do seu áudio (coloque o arquivo dentro da pasta assets/)
    audioPath: "assets/final-audio.mp3",
    audioLabel: "Ouvir mensagem de áudio",
  },
};
