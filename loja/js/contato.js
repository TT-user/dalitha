// Contatos da Dalitha: preencha aqui e a loja inteira se ajusta sozinha (QR codes do rodapé,
// sacolinha, botões e a página de atendimento). O que ficar vazio simplesmente não aparece.
export const CONTATO = {
  whats: '',              // WhatsApp da loja: só dígitos, com 55 + DDD. Ex.: '5532999998888'
  instagram: 'lojadalitha', // só o @, sem o símbolo
  tiktok: '',             // só o @, sem o símbolo
  grupo: '',              // link de convite do grupo: 'https://chat.whatsapp.com/...'
  cidade: '',             // onde a loja fica, para aparecer no rodapé e no atendimento. Ex.: 'Caparaó, MG'
  horario: '',            // horário de atendimento. Ex.: 'Segunda a sábado, das 9h às 19h'
};

export const linkInstagram = () => (CONTATO.instagram ? `https://www.instagram.com/${encodeURIComponent(CONTATO.instagram)}/` : '');
export const linkWhats = (msg) => (CONTATO.whats ? `https://wa.me/${CONTATO.whats}` : 'https://wa.me/') + (msg ? '?text=' + encodeURIComponent(msg) : '');
