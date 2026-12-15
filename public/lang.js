// Interface language: English, Brazilian Portuguese or Spanish.
// Picked from the browser / device languages (navigator.languages), else English.
// Keys are the English strings themselves; a missing translation falls back to English.
(function () {
  'use strict';

  var SUPPORTED = ['en', 'pt', 'es'];
  var HTML_LANG = { en: 'en', pt: 'pt-BR', es: 'es' };

  function detect() {
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || 'en'];
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i] || '').toLowerCase().slice(0, 2);
      if (SUPPORTED.indexOf(code) > -1) return code;
    }
    return 'en';
  }

  var D = {
    pt: {
      // ── page ──
      'PerfectName — AI Name Generator, One Chat Away | perfectname.net': 'PerfectName — Gerador de nomes com IA, num chat | perfectname.net',
      'Menu': 'Menu',
      'New chat': 'Nova conversa',
      'Recent': 'Recentes',
      'Sign in to save your conversations.': 'Entre para salvar suas conversas.',
      'Login': 'Entrar',
      '⎋ Log out': '⎋ Sair',
      'Log out': 'Sair',
      'Message': 'Mensagem',
      'Send': 'Enviar',
      'Describe what you need a name for…': 'Descreva para o que você precisa de um nome…',
      'Privacy': 'Privacidade',
      'Terms': 'Termos',
      'Contact': 'Contato',
      'Help': 'Ajuda',
      'Close': 'Fechar',
      'Sign in to PerfectName': 'Entre no PerfectName',
      'Free to sign up — takes 10 seconds.': 'Cadastro grátis — leva 10 segundos.',
      'Continue with Google': 'Continuar com o Google',
      'or': 'ou',
      'Email': 'E-mail',
      'your@email.com': 'seu@email.com',
      'Send magic link': 'Enviar link de acesso',
      'legal_html': 'Ao continuar, você concorda com nossos <a href="/terms.html">Termos</a> e com a <a href="/privacy.html">Política de Privacidade</a>.',
      'Check your inbox for the magic link ✓': 'Confira seu e-mail: enviamos o link de acesso ✓',
      'Error: ': 'Erro: ',

      // ── welcome ──
      'AI naming studio': 'Estúdio de nomes com IA',
      'Name it.': 'O nome',
      'Perfectly.': 'perfeito.',
      'Welcome back, {name}. What are we naming today?': 'Que bom te ver de novo, {name}. O que vamos nomear hoje?',
      "Business names, baby names, usernames and more. Pick a tool and I'll guide you step by step.": 'Nomes de empresa, de bebê, de usuário e mais. Escolha uma ferramenta e eu te guio passo a passo.',
      "Pick a tool above and I'll guide you step by step ↑": 'Escolha uma ferramenta acima e eu te guio passo a passo ↑',

      // ── tools ──
      'Business Name Generator': 'Gerador de Nomes de Empresa',
      'Brandable names for your company': 'Nomes marcantes para sua empresa',
      'Baby Name Generator': 'Gerador de Nomes de Bebê',
      'Trending, meaningful names': 'Nomes em alta e com significado',
      'Project Name Generator': 'Gerador de Nomes de Projeto',
      'Apps, startups, campaigns, teams': 'Apps, startups, campanhas, equipes',
      'Username Generator': 'Gerador de Nomes de Usuário',
      'Instagram, TikTok, X, gaming…': 'Instagram, TikTok, X, games…',
      'Password Generator': 'Gerador de Senhas',
      '100% local — nothing sent anywhere': '100% local — nada é enviado',

      "Let's find the perfect name for your business. What does your business do?": 'Vamos achar o nome perfeito para sua empresa. O que ela faz?',
      'What does your business do?': 'O que sua empresa faz?',
      'e.g. handmade candles sold online, a legal consulting firm…': 'ex.: velas artesanais vendidas online, uma consultoria jurídica…',
      'Which industry fits best?': 'Qual setor combina mais?',
      'What name style do you like?': 'Que estilo de nome você prefere?',
      'What brand tone are you going for?': 'Qual tom de marca você busca?',

      "Let's find a beautiful name. Who's it for?": 'Vamos encontrar um nome lindo. Para quem é?',
      "Who's this name for?": 'Para quem é o nome?',
      'Any preferred origin?': 'Alguma origem preferida?',
      'Preferred name length?': 'Tamanho do nome?',
      'What vibe are you feeling?': 'Qual a vibe?',
      'Should it start with a specific letter? (optional)': 'Deve começar com alguma letra? (opcional)',
      'e.g. A, M, S…': 'ex.: A, M, S…',

      'What are you building? Describe your project.': 'O que você está construindo? Descreva seu projeto.',
      'Describe your project': 'Descreva seu projeto',
      'e.g. a mobile app to track daily habits, an internal HR tool…': 'ex.: um app para acompanhar hábitos, uma ferramenta interna de RH…',
      'What type of project is it?': 'Que tipo de projeto é?',
      'What name style?': 'Que estilo de nome?',
      'What tone?': 'Qual tom?',

      "Let's build you a username. What are you about? (optional — you can skip)": 'Vamos criar seu nome de usuário. Sobre o que é seu perfil? (opcional — pode pular)',
      'What are you about? (optional)': 'Sobre o que é seu perfil? (opcional)',
      'e.g. fitness, photography, gaming, cooking, music producer…': 'ex.: fitness, fotografia, games, culinária, produção musical…',
      'Your name or nickname to include? (optional)': 'Seu nome ou apelido para incluir? (opcional)',
      'e.g. Alex, Sam, Mike…': 'ex.: Ana, Léo, Bia…',
      'Which platform is this for?': 'Para qual plataforma?',
      'Any style preference?': 'Alguma preferência de estilo?',
      'What vibe?': 'Qual vibe?',

      "Let's generate a strong password. How long should it be?": 'Vamos gerar uma senha forte. Qual o tamanho?',
      'How long should the password be?': 'Qual o tamanho da senha?',
      'Which character types should it include?': 'Quais tipos de caractere incluir?',

      // ── options ──
      'Technology': 'Tecnologia', 'E-commerce / Retail': 'E-commerce / Varejo', 'Health & Wellness': 'Saúde e bem-estar',
      'Food & Beverage': 'Alimentos e bebidas', 'Finance & Consulting': 'Finanças e consultoria', 'Beauty & Fashion': 'Beleza e moda',
      'Education': 'Educação', 'Real Estate': 'Imóveis', 'Marketing & Agency': 'Marketing e agências', 'Creative & Design': 'Criação e design',
      'Travel & Hospitality': 'Turismo e hotelaria', 'Other': 'Outro',
      'Any': 'Qualquer', 'Flat vector': 'Vetor flat', 'Black & White': 'Preto e branco', 'Colorful': 'Colorido', '3D / Metallic': '3D / Metálico',
      'Professional': 'Profissional', 'Playful': 'Divertido', 'Bold': 'Ousado', 'Minimal': 'Minimalista', 'Trustworthy': 'Confiável',
      'Innovative': 'Inovador', 'Warm': 'Acolhedor',
      'Mixed styles': 'Estilos variados', 'Single word': 'Uma palavra', 'Two words combined': 'Duas palavras juntas',
      'Invented word': 'Palavra inventada', '.com-friendly suffix': 'Sufixo bom para .com',
      'Any / Surprise me': 'Qualquer / Me surpreenda', 'Girl': 'Menina', 'Boy': 'Menino', 'Unisex': 'Unissex',
      'Brazilian / Portuguese': 'Brasileira / Portuguesa', 'Spanish / Latin American': 'Espanhola / Latino-americana',
      'Indigenous Brazilian (Tupi-Guarani)': 'Indígena brasileira (tupi-guarani)', 'African-Brazilian': 'Afro-brasileira',
      'English': 'Inglesa', 'Latin': 'Latina', 'Greek': 'Grega', 'Hebrew': 'Hebraica', 'French': 'Francesa', 'Italian': 'Italiana',
      'Scandinavian': 'Escandinava', 'Celtic / Irish': 'Celta / Irlandesa', 'Slavic': 'Eslava', 'German': 'Alemã', 'Arabic': 'Árabe',
      'Japanese': 'Japonesa', 'Sanskrit / Indian': 'Sânscrita / Indiana', 'African': 'Africana', 'Persian': 'Persa',
      'Any length': 'Qualquer tamanho', 'Short (1–4 letters)': 'Curto (1–4 letras)', 'Medium (5–7 letters)': 'Médio (5–7 letras)',
      'Long (8+ letters)': 'Longo (8+ letras)',
      'Classic': 'Clássico', 'Modern': 'Moderno', 'Nature': 'Natureza', 'Royal': 'Nobre', 'Short & Strong': 'Curto e forte',
      'Mythological': 'Mitológico', 'Unique & Rare': 'Único e raro',
      'Mobile app': 'App mobile', 'Web app / SaaS': 'App web / SaaS', 'Internal tool': 'Ferramenta interna',
      'Marketing campaign': 'Campanha de marketing', 'Open source project': 'Projeto open source', 'Game': 'Jogo',
      'Research project': 'Projeto de pesquisa', 'Event / Conference': 'Evento / Conferência', 'Product launch': 'Lançamento de produto',
      'Mixed': 'Variado', 'Single punchy word': 'Uma palavra de impacto', 'Acronym': 'Sigla', 'Metaphorical / Abstract': 'Metafórico / Abstrato',
      'Codename style': 'Estilo codinome', 'Technical': 'Técnico', 'Creative': 'Criativo', 'Inspiring': 'Inspirador',
      'Any / Universal': 'Qualquer / Universal', 'Twitch / Gaming': 'Twitch / Games',
      'Short & Punchy': 'Curto e marcante', 'With numbers': 'Com números', 'With underscores': 'Com underline',
      'All lowercase': 'Tudo minúsculo', 'Creative / Invented': 'Criativo / Inventado',
      'Cool': 'Descolado', 'Funny': 'Engraçado', 'Mysterious': 'Misterioso', 'Cute': 'Fofo', 'Powerful': 'Poderoso', 'Minimalist': 'Minimalista',
      '12 characters': '12 caracteres', '16 characters': '16 caracteres', '20 characters': '20 caracteres',
      '24 characters': '24 caracteres', '32 characters': '32 caracteres',
      'Uppercase (A–Z)': 'Maiúsculas (A–Z)', 'Lowercase (a–z)': 'Minúsculas (a–z)', 'Numbers (0–9)': 'Números (0–9)', 'Symbols (!@#$…)': 'Símbolos (!@#$…)',
      'girl': 'menina', 'boy': 'menino', 'unisex': 'unissex',

      // ── steps & results ──
      // domain check
      'Domain': 'Domínio',
      'Check the domain of the name you like': 'Veja o domínio do nome que você gostou',
      'Name': 'Nome',
      'Another name…': 'Outro nome…',
      'Or type your own': 'Ou digite o seu',
      'e.g. mybrand': 'ex.: minhamarca',
      'Check': 'Verificar',
      'See alternatives at {partner}': 'Ver alternativas na {partner}',
      'See domains for {name}': 'Ver domínios de {name}',
      'Checking with the official registries…': 'Consultando os registros oficiais…',
      'Available': 'Livre',
      'Already has an owner': 'Já tem dono',
      'Could not check right now': 'Não deu para verificar agora',
      'Register at {partner}': 'Registrar na {partner}',
      'Check at {partner}': 'Ver na {partner}',
      '(opens in a new tab)': '(abre em nova aba)',
      'Partner links: we may earn a commission, at no extra cost to you.': 'Links de parceiros: podemos receber comissão, sem custo extra para você.',
      'Could not check domains right now. Please try again in a moment.': 'Não deu para verificar os domínios agora. Tente de novo em instantes.',
      // reactions between steps
      'Good choice!': 'Boa escolha!',
      'Makes sense.': 'Faz sentido.',
      'Love that.': 'Adorei.',
      "Great — let's go that way.": 'Ótimo, vamos por esse caminho.',
      'Nice pick.': 'Bela escolha.',
      'Perfect.': 'Perfeito.',
      'Got it.': 'Entendi.',
      'Sounds great.': 'Parece ótimo.',
      'Nice — that helps a lot.': 'Legal, isso ajuda muito.',
      'Love the idea.': 'Gostei da ideia.',
      'No problem, moving on.': 'Sem problema, seguimos.',
      'All good — we can skip that.': 'Tudo bem, podemos pular essa.',
      'Here it comes.': 'Lá vai.',
      'Give me a second — thinking of names for you…': 'Só um instante, estou pensando em nomes para você…',
      'Continue →': 'Continuar →',
      '← Back': '← Voltar',
      'Who is it for? Describe your ideal customer.': 'Para quem é? Descreva o seu cliente ideal.',
      'e.g. women aged 25–45 who want to slow down after work': 'ex.: mulheres de 25 a 45 anos que querem desacelerar depois do trabalho',
      'What makes you different from competitors? (optional)': 'O que te diferencia dos concorrentes? (opcional)',
      'e.g. soy wax, scents inspired by places in Minas Gerais': 'ex.: cera de soja, aromas inspirados em lugares de Minas',
      'What should the name make people feel? Pick up to 3.': 'Que sensação o nome deve passar? Escolha até 3.',
      'Calm': 'Calma', 'Warmth': 'Aconchego', 'Sophistication': 'Sofisticação', 'Trust': 'Confiança', 'Fun': 'Diversão', 'Boldness': 'Ousadia',
      'Innovation': 'Inovação', 'Tradition': 'Tradição', 'Freedom': 'Liberdade', 'Exclusivity': 'Exclusividade', 'Energy': 'Energia',
      'Anything else? Brands you admire, words to use or avoid (optional)': 'Mais alguma coisa? Marcas que você admira, palavras para usar ou evitar (opcional)',
      'e.g. I like Nubank and Havaianas; avoid "studio"': 'ex.: gosto da Nubank e da Havaianas; evitar "studio"',
      'Understanding your business…': 'Entendendo o seu negócio…', 'Exploring directions for the name…': 'Explorando caminhos para o nome…',
      'Brainstorming candidates…': 'Criando candidatos…', 'Picking the strongest ones…': 'Escolhendo os melhores…',
      'Rate {name}': 'Avaliar {name}', 'Good': 'Bom', 'OK': 'Razoável', 'Bad': 'Ruim',
      'Want to use your name, surname or a family name? (optional)': 'Quer usar o seu nome, sobrenome ou de alguém da família? (opcional)',
      'e.g. Almeida, Prado (common for law firms, clinics and family businesses)': 'ex.: Almeida, Prado (comum em advocacia, clínicas e negócios de família)',
      'On the sign: {name}': 'Na fachada: {name}',
      'How should the name sound?': 'Como o nome deve soar?',
      'In my language': 'Em português', 'In English': 'Em inglês', "Doesn't matter": 'Tanto faz',
      'Any word to include or avoid? (optional)': 'Alguma palavra para incluir ou evitar? (opcional)',
      'e.g. include "wax"; avoid "studio"': 'ex.: incluir "vela"; evitar "studio"',
      'Skip': 'Pular',
      '(skipped)': '(pulado)',
      'default': 'padrão',
      'Ask for more, a different style, shorter ones…': 'Peça mais, outro estilo, nomes mais curtos…',
      'Something went wrong generating that.': 'Algo deu errado ao gerar.',
      'Try again': 'Tentar de novo',
      "Here's your new password:": 'Aqui está sua nova senha:',
      'Copy': 'Copiar',
      'Copied!': 'Copiado!',
      'Generated entirely in your browser — never sent to any server.': 'Gerada inteiramente no seu navegador — nunca enviada a nenhum servidor.',
      '🔥 Trending': '🔥 Em alta',
      'More like this': 'Mais parecidos',
      'Shorter ones': 'Mais curtos',
      'More playful': 'Mais divertidos',
      'Something different': 'Algo diferente',
      '✨ Start a new one': '✨ Começar outro',
      'Like what you see?': 'Gostou?',
      'Create a free account to save this conversation and pick it up again later.': 'Crie uma conta grátis para salvar esta conversa e continuar depois.',
      'Create free account': 'Criar conta grátis',
      'Dismiss': 'Dispensar',
      'Something went wrong with that follow-up. ': 'Algo deu errado com esse pedido. ',
      'Conversation': 'Conversa',
      'This is a saved conversation — keep typing below to continue it, or': 'Esta é uma conversa salva — continue digitando abaixo, ou',
      'This is a saved conversation.': 'Esta é uma conversa salva.',
    },

    es: {
      'Domain': 'Dominio',
      'Check the domain of the name you like': 'Revisa el dominio del nombre que te gustó',
      'Name': 'Nombre',
      'Another name…': 'Otro nombre…',
      'Or type your own': 'O escribe el tuyo',
      'e.g. mybrand': 'ej.: mimarca',
      'Check': 'Verificar',
      'See alternatives at {partner}': 'Ver alternativas en {partner}',
      'See domains for {name}': 'Ver dominios de {name}',
      'Checking with the official registries…': 'Consultando los registros oficiales…',
      'Available': 'Libre',
      'Already has an owner': 'Ya tiene dueño',
      'Could not check right now': 'No se pudo verificar ahora',
      'Register at {partner}': 'Registrar en {partner}',
      'Check at {partner}': 'Ver en {partner}',
      '(opens in a new tab)': '(se abre en una pestaña nueva)',
      'Partner links: we may earn a commission, at no extra cost to you.': 'Enlaces de socios: podemos recibir una comisión, sin costo extra para ti.',
      'Could not check domains right now. Please try again in a moment.': 'No se pudieron verificar los dominios ahora. Inténtalo de nuevo en un momento.',
      'Good choice!': '¡Buena elección!',
      'Makes sense.': 'Tiene sentido.',
      'Love that.': 'Me encanta.',
      "Great — let's go that way.": 'Genial, vamos por ese camino.',
      'Nice pick.': 'Buena opción.',
      'Perfect.': 'Perfecto.',
      'Got it.': 'Entendido.',
      'Sounds great.': 'Suena genial.',
      'Nice — that helps a lot.': 'Genial, eso ayuda mucho.',
      'Love the idea.': 'Me gusta la idea.',
      'No problem, moving on.': 'Sin problema, seguimos.',
      'All good — we can skip that.': 'Todo bien, podemos saltar esa.',
      'Here it comes.': 'Ahí va.',
      'Give me a second — thinking of names for you…': 'Un momento, estoy pensando en nombres para ti…',
      'PerfectName — AI Name Generator, One Chat Away | perfectname.net': 'PerfectName — Generador de nombres con IA, en un chat | perfectname.net',
      'Menu': 'Menú',
      'New chat': 'Nuevo chat',
      'Recent': 'Recientes',
      'Sign in to save your conversations.': 'Inicia sesión para guardar tus conversaciones.',
      'Login': 'Entrar',
      '⎋ Log out': '⎋ Salir',
      'Log out': 'Salir',
      'Message': 'Mensaje',
      'Send': 'Enviar',
      'Describe what you need a name for…': 'Describe para qué necesitas un nombre…',
      'Privacy': 'Privacidad',
      'Terms': 'Términos',
      'Contact': 'Contacto',
      'Help': 'Ayuda',
      'Close': 'Cerrar',
      'Sign in to PerfectName': 'Entra en PerfectName',
      'Free to sign up — takes 10 seconds.': 'Registro gratis — toma 10 segundos.',
      'Continue with Google': 'Continuar con Google',
      'or': 'o',
      'Email': 'Correo',
      'your@email.com': 'tu@correo.com',
      'Send magic link': 'Enviar enlace de acceso',
      'legal_html': 'Al continuar, aceptas nuestros <a href="/terms.html">Términos</a> y la <a href="/privacy.html">Política de Privacidad</a>.',
      'Check your inbox for the magic link ✓': 'Revisa tu correo: te enviamos el enlace de acceso ✓',
      'Error: ': 'Error: ',

      'AI naming studio': 'Estudio de nombres con IA',
      'Name it.': 'El nombre',
      'Perfectly.': 'perfecto.',
      'Welcome back, {name}. What are we naming today?': 'Qué bueno verte de nuevo, {name}. ¿Qué nombramos hoy?',
      "Business names, baby names, usernames and more. Pick a tool and I'll guide you step by step.": 'Nombres de empresa, de bebé, de usuario y más. Elige una herramienta y te guío paso a paso.',
      "Pick a tool above and I'll guide you step by step ↑": 'Elige una herramienta arriba y te guío paso a paso ↑',

      'Business Name Generator': 'Generador de Nombres de Empresa',
      'Brandable names for your company': 'Nombres con marca para tu empresa',
      'Baby Name Generator': 'Generador de Nombres de Bebé',
      'Trending, meaningful names': 'Nombres de moda y con significado',
      'Project Name Generator': 'Generador de Nombres de Proyecto',
      'Apps, startups, campaigns, teams': 'Apps, startups, campañas, equipos',
      'Username Generator': 'Generador de Nombres de Usuario',
      'Instagram, TikTok, X, gaming…': 'Instagram, TikTok, X, gaming…',
      'Password Generator': 'Generador de Contraseñas',
      '100% local — nothing sent anywhere': '100% local — no se envía nada',

      "Let's find the perfect name for your business. What does your business do?": 'Encontremos el nombre perfecto para tu negocio. ¿A qué se dedica?',
      'What does your business do?': '¿A qué se dedica tu negocio?',
      'e.g. handmade candles sold online, a legal consulting firm…': 'ej.: velas artesanales vendidas online, una consultora legal…',
      'Which industry fits best?': '¿Qué sector encaja mejor?',
      'What name style do you like?': '¿Qué estilo de nombre te gusta?',
      'What brand tone are you going for?': '¿Qué tono de marca buscas?',

      "Let's find a beautiful name. Who's it for?": 'Encontremos un nombre precioso. ¿Para quién es?',
      "Who's this name for?": '¿Para quién es el nombre?',
      'Any preferred origin?': '¿Algún origen preferido?',
      'Preferred name length?': '¿Largo del nombre?',
      'What vibe are you feeling?': '¿Qué estilo buscas?',
      'Should it start with a specific letter? (optional)': '¿Debe empezar con alguna letra? (opcional)',
      'e.g. A, M, S…': 'ej.: A, M, S…',

      'What are you building? Describe your project.': '¿Qué estás construyendo? Describe tu proyecto.',
      'Describe your project': 'Describe tu proyecto',
      'e.g. a mobile app to track daily habits, an internal HR tool…': 'ej.: una app para seguir hábitos diarios, una herramienta interna de RR. HH.…',
      'What type of project is it?': '¿Qué tipo de proyecto es?',
      'What name style?': '¿Qué estilo de nombre?',
      'What tone?': '¿Qué tono?',

      "Let's build you a username. What are you about? (optional — you can skip)": 'Creemos tu nombre de usuario. ¿De qué trata tu perfil? (opcional — puedes saltarlo)',
      'What are you about? (optional)': '¿De qué trata tu perfil? (opcional)',
      'e.g. fitness, photography, gaming, cooking, music producer…': 'ej.: fitness, fotografía, gaming, cocina, producción musical…',
      'Your name or nickname to include? (optional)': '¿Tu nombre o apodo para incluir? (opcional)',
      'e.g. Alex, Sam, Mike…': 'ej.: Ana, Leo, Sofi…',
      'Which platform is this for?': '¿Para qué plataforma?',
      'Any style preference?': '¿Alguna preferencia de estilo?',
      'What vibe?': '¿Qué estilo?',

      "Let's generate a strong password. How long should it be?": 'Generemos una contraseña segura. ¿Qué largo debe tener?',
      'How long should the password be?': '¿Qué largo debe tener la contraseña?',
      'Which character types should it include?': '¿Qué tipos de caracteres incluir?',

      'Technology': 'Tecnología', 'E-commerce / Retail': 'E-commerce / Retail', 'Health & Wellness': 'Salud y bienestar',
      'Food & Beverage': 'Comida y bebidas', 'Finance & Consulting': 'Finanzas y consultoría', 'Beauty & Fashion': 'Belleza y moda',
      'Education': 'Educación', 'Real Estate': 'Inmobiliaria', 'Marketing & Agency': 'Marketing y agencias', 'Creative & Design': 'Creatividad y diseño',
      'Travel & Hospitality': 'Turismo y hotelería', 'Other': 'Otro',
      'Any': 'Cualquiera', 'Flat vector': 'Vector plano', 'Black & White': 'Blanco y negro', 'Colorful': 'Colorido', '3D / Metallic': '3D / Metálico',
      'Professional': 'Profesional', 'Playful': 'Divertido', 'Bold': 'Audaz', 'Minimal': 'Minimalista', 'Trustworthy': 'Confiable',
      'Innovative': 'Innovador', 'Warm': 'Cercano',
      'Mixed styles': 'Estilos variados', 'Single word': 'Una palabra', 'Two words combined': 'Dos palabras juntas',
      'Invented word': 'Palabra inventada', '.com-friendly suffix': 'Sufijo bueno para .com',
      'Any / Surprise me': 'Cualquiera / Sorpréndeme', 'Girl': 'Niña', 'Boy': 'Niño', 'Unisex': 'Unisex',
      'Brazilian / Portuguese': 'Brasileño / Portugués', 'Spanish / Latin American': 'Español / Latinoamericano',
      'Indigenous Brazilian (Tupi-Guarani)': 'Indígena brasileño (tupí-guaraní)', 'African-Brazilian': 'Afrobrasileño',
      'English': 'Inglés', 'Latin': 'Latín', 'Greek': 'Griego', 'Hebrew': 'Hebreo', 'French': 'Francés', 'Italian': 'Italiano',
      'Scandinavian': 'Escandinavo', 'Celtic / Irish': 'Celta / Irlandés', 'Slavic': 'Eslavo', 'German': 'Alemán', 'Arabic': 'Árabe',
      'Japanese': 'Japonés', 'Sanskrit / Indian': 'Sánscrito / Indio', 'African': 'Africano', 'Persian': 'Persa',
      'Any length': 'Cualquier largo', 'Short (1–4 letters)': 'Corto (1–4 letras)', 'Medium (5–7 letters)': 'Medio (5–7 letras)',
      'Long (8+ letters)': 'Largo (8+ letras)',
      'Classic': 'Clásico', 'Modern': 'Moderno', 'Nature': 'Naturaleza', 'Royal': 'Elegante', 'Short & Strong': 'Corto y fuerte',
      'Mythological': 'Mitológico', 'Unique & Rare': 'Único y raro',
      'Mobile app': 'App móvil', 'Web app / SaaS': 'App web / SaaS', 'Internal tool': 'Herramienta interna',
      'Marketing campaign': 'Campaña de marketing', 'Open source project': 'Proyecto open source', 'Game': 'Juego',
      'Research project': 'Proyecto de investigación', 'Event / Conference': 'Evento / Conferencia', 'Product launch': 'Lanzamiento de producto',
      'Mixed': 'Variado', 'Single punchy word': 'Una palabra con fuerza', 'Acronym': 'Sigla', 'Metaphorical / Abstract': 'Metafórico / Abstracto',
      'Codename style': 'Estilo nombre en clave', 'Technical': 'Técnico', 'Creative': 'Creativo', 'Inspiring': 'Inspirador',
      'Any / Universal': 'Cualquiera / Universal', 'Twitch / Gaming': 'Twitch / Gaming',
      'Short & Punchy': 'Corto y llamativo', 'With numbers': 'Con números', 'With underscores': 'Con guiones bajos',
      'All lowercase': 'Todo en minúsculas', 'Creative / Invented': 'Creativo / Inventado',
      'Cool': 'Cool', 'Funny': 'Gracioso', 'Mysterious': 'Misterioso', 'Cute': 'Tierno', 'Powerful': 'Poderoso', 'Minimalist': 'Minimalista',
      '12 characters': '12 caracteres', '16 characters': '16 caracteres', '20 characters': '20 caracteres',
      '24 characters': '24 caracteres', '32 characters': '32 caracteres',
      'Uppercase (A–Z)': 'Mayúsculas (A–Z)', 'Lowercase (a–z)': 'Minúsculas (a–z)', 'Numbers (0–9)': 'Números (0–9)', 'Symbols (!@#$…)': 'Símbolos (!@#$…)',
      'girl': 'niña', 'boy': 'niño', 'unisex': 'unisex',

      'Continue →': 'Continuar →',
      '← Back': '← Volver',
      'Who is it for? Describe your ideal customer.': '¿Para quién es? Describe a tu cliente ideal.',
      'e.g. women aged 25–45 who want to slow down after work': 'ej.: mujeres de 25 a 45 años que quieren desconectar después del trabajo',
      'What makes you different from competitors? (optional)': '¿Qué te diferencia de la competencia? (opcional)',
      'e.g. soy wax, scents inspired by places in Minas Gerais': 'ej.: cera de soja, aromas inspirados en lugares de tu región',
      'What should the name make people feel? Pick up to 3.': '¿Qué debe transmitir el nombre? Elige hasta 3.',
      'Calm': 'Calma', 'Warmth': 'Calidez', 'Sophistication': 'Sofisticación', 'Trust': 'Confianza', 'Fun': 'Diversión', 'Boldness': 'Audacia',
      'Innovation': 'Innovación', 'Tradition': 'Tradición', 'Freedom': 'Libertad', 'Exclusivity': 'Exclusividad', 'Energy': 'Energía',
      'Anything else? Brands you admire, words to use or avoid (optional)': '¿Algo más? Marcas que admiras, palabras para usar o evitar (opcional)',
      'e.g. I like Nubank and Havaianas; avoid "studio"': 'ej.: me gustan Nubank y Havaianas; evitar "studio"',
      'Understanding your business…': 'Entendiendo tu negocio…', 'Exploring directions for the name…': 'Explorando caminos para el nombre…',
      'Brainstorming candidates…': 'Creando candidatos…', 'Picking the strongest ones…': 'Eligiendo los mejores…',
      'Rate {name}': 'Calificar {name}', 'Good': 'Bueno', 'OK': 'Regular', 'Bad': 'Malo',
      'Want to use your name, surname or a family name? (optional)': '¿Quieres usar tu nombre, apellido o el de tu familia? (opcional)',
      'e.g. Almeida, Prado (common for law firms, clinics and family businesses)': 'ej.: García, Pérez (común en despachos, clínicas y negocios familiares)',
      'On the sign: {name}': 'En el letrero: {name}',
      'How should the name sound?': '¿Cómo debe sonar el nombre?',
      'In my language': 'En español', 'In English': 'En inglés', "Doesn't matter": 'Da igual',
      'Any word to include or avoid? (optional)': '¿Alguna palabra para incluir o evitar? (opcional)',
      'e.g. include "wax"; avoid "studio"': 'ej.: incluir "vela"; evitar "studio"',
      'Skip': 'Saltar',
      '(skipped)': '(omitido)',
      'default': 'predeterminado',
      'Ask for more, a different style, shorter ones…': 'Pide más, otro estilo, nombres más cortos…',
      'Something went wrong generating that.': 'Algo salió mal al generar.',
      'Try again': 'Intentar de nuevo',
      "Here's your new password:": 'Aquí está tu nueva contraseña:',
      'Copy': 'Copiar',
      'Copied!': '¡Copiado!',
      'Generated entirely in your browser — never sent to any server.': 'Generada por completo en tu navegador — nunca se envía a ningún servidor.',
      '🔥 Trending': '🔥 De moda',
      'More like this': 'Más como estos',
      'Shorter ones': 'Más cortos',
      'More playful': 'Más divertidos',
      'Something different': 'Algo distinto',
      '✨ Start a new one': '✨ Empezar otro',
      'Like what you see?': '¿Te gusta?',
      'Create a free account to save this conversation and pick it up again later.': 'Crea una cuenta gratis para guardar esta conversación y seguir después.',
      'Create free account': 'Crear cuenta gratis',
      'Dismiss': 'Descartar',
      'Something went wrong with that follow-up. ': 'Algo salió mal con ese pedido. ',
      'Conversation': 'Conversación',
      'This is a saved conversation — keep typing below to continue it, or': 'Esta es una conversación guardada — sigue escribiendo abajo, o',
      'This is a saved conversation.': 'Esta es una conversación guardada.',

    }
  };

  // English text for the keys that hold markup.
  var EN_HTML = {
    'legal_html': 'By continuing you agree to our <a href="/terms.html">Terms</a> and <a href="/privacy.html">Privacy Policy</a>.',
  };

  var lang = detect();

  /** Translate an English string; {name} placeholders are filled from vars. */
  function t(key, vars) {
    var table = D[lang] || {};
    var s = Object.prototype.hasOwnProperty.call(table, key) ? table[key] : (EN_HTML[key] || key);
    if (vars) {
      Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); });
    }
    return s;
  }

  /** Translate static markup: data-i18n (text), data-i18n-html, data-i18n-ph (placeholder), data-i18n-aria. */
  function apply(root) {
    root = root || document;
    root.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n') || el.textContent.trim();
      el.setAttribute('data-i18n', key);
      el.textContent = t(key);
    });
    root.querySelectorAll('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    root.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
    root.querySelectorAll('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    // The blog (blog.perfectname.net) serves English at /, Portuguese at /pt/ and Spanish at /es/.
    root.querySelectorAll('a[data-blog-link]').forEach(function (a) {
      a.setAttribute('href', 'https://blog.perfectname.net/' + (lang === 'en' ? '' : lang + '/'));
    });
    var titleKey = document.documentElement.getAttribute('data-i18n-title');
    if (titleKey) document.title = t(titleKey);
  }

  document.documentElement.lang = HTML_LANG[lang];
  // An earlier version saved a manual choice here; the device language decides now.
  try { localStorage.removeItem('pn_lang'); } catch (e) {}
  document.addEventListener('DOMContentLoaded', function () { apply(document); });

  window.PN_I18N = { lang: lang, t: t, apply: apply, supported: SUPPORTED.slice() };
})();
