const cadastrar = [
  "cadastro",
  "Cadastrar um cliente",
  "Abra Clientes e busque pelo nome ou sobrenome para evitar duplicatas.",
  "Preencha nome, telefone com DDD, e-mail e veículo. Toque em Adicionar cliente.",
  "Para corrigir dados, localize a pessoa, toque em Editar e salve as alterações.",
];

const acesso = [
  "acesso",
  "Liberar o acesso após o serviço",
  "Em Clientes, confira a pessoa e o veículo. Toque em Liberar acesso e descreva o serviço concluído.",
  "Confira o responsável. Se houver uma lista, escolha quem fez o serviço ou mantenha Atendimento pela oficina quando for o caso.",
  "Marque a confirmação e toque em Registrar e liberar acesso. Entregue em particular o usuário e a senha temporária de oito números. A senha aparece uma única vez.",
  "Oriente o cliente a criar a própria senha e entrar novamente.",
];

const gerenciar = [
  "gerenciar",
  "Registrar novos serviços e gerenciar o acesso",
  "Em Clientes, procure o cliente e abra Gerenciar acesso. Para outro serviço concluído, preencha a descrição, confira o responsável, marque a confirmação e toque em Adicionar ao histórico.",
  "Se o cliente perdeu a senha, confirme a identidade dele antes de usar Gerar nova senha. Entregue os novos dados em particular.",
  "Para interromper o login, use Suspender acesso. Excluir o cliente também apaga o histórico.",
];

const administrador = [
  [
    "equipe",
    "Cadastrar e gerenciar mecânicos",
    "No painel Administrador, abra Mecânicos. Confira em Contas de mecânicos se o profissional já tem cadastro.",
    "Para criar uma conta, informe nome, usuário exclusivo sem espaços ou acentos, e-mail e senha. Confira se a conta está ativa, salve e entregue o acesso ao mecânico em particular.",
    "Busque pelo nome para Editar os dados. Use Desativar para interromper o acesso sem excluir a conta.",
  ],
  [
    "oficina",
    "Receber pedidos de orçamento",
    "Abra WhatsApp e procure WhatsApp da oficina. Informe o número comercial com DDD e toque em Salvar WhatsApp.",
    "Esse é o destino de Solicitar orçamento no portal do cliente. Use Cadastrar contato de WhatsApp para incluir outros contatos na lista.",
  ],
  [
    "direto",
    "Autorizar o contato direto",
    "Em Mecânicos, encontre o profissional e abra WhatsApp profissional. Confirme com ele se pode compartilhar o número.",
    "Digite o número com DDD, marque a autorização e toque em Salvar contato profissional. Se trocar o número, marque a autorização novamente.",
    "Confira o estado Contato autorizado. Para revogar, desmarque e salve. O contato direto depende do responsável registrado no serviço.",
  ],
  cadastrar,
  acesso,
  gerenciar,
  [
    "historico",
    "Conferir quem fez cada serviço",
    "Abra Clientes e procure pelo nome. Em Clientes cadastrados, toque em Histórico.",
    "Confira a data, o serviço registrado e o responsável. Um atendimento registrado pela oficina pode ficar sem mecânico individual.",
  ],
  [
    "assinatura",
    "Consultar a avaliação e a assinatura",
    "No cadastro, se solicitado, digite o código de seis dígitos enviado ao administrador. Ele vale por 10 minutos. As 24 horas começam quando você conclui o cadastro.",
    "Confira o prazo no e-mail de boas-vindas. O aviso de vencimento chega nas duas últimas horas da avaliação. Após a renovação, confira o próximo vencimento no e-mail de confirmação.",
    "Se perder a senha, abra Já tenho cadastro e toque em Esqueci minha senha. O link enviado ao administrador vale por 30 minutos e só pode ser usado uma vez.",
    "Se a oficina estiver em avaliação, acompanhe o prazo de 24 horas e o valor mensal no aviso do aplicativo.",
    "Quando aparecer Ativar pelo WhatsApp ou Renovar pelo WhatsApp, confira a identificação da oficina e envie a solicitação ao suporte.",
    "Se a tela estiver bloqueada, após a confirmação do suporte toque em Verificar liberação.",
  ],
];

const gestao = [
  [
    "alternar",
    "Alternar entre administração e oficina",
    "Abra o menu Administrador e toque em Abrir área do mecânico. Nesse perfil, abra Guia de primeiro acesso para ver as rotinas da oficina.",
    "Para retornar, abra o menu Mecânico e toque em Voltar à administração.",
  ],
  [
    "licencas",
    "Gerenciar licenças e mensalidade",
    "Abra a aba Oficinas. Busque por nome ou número e filtre pela situação. Confira o vencimento e abra Gerenciar licença.",
    "Após conferir o Pix, use Renovar por 1 mês. Isso também remove a suspensão. Para uma extensão curta, use Acrescentar 1 dia.",
    "Para bloquear ou restabelecer o acesso, confira a oficina antes de usar Suspender acesso ou Remover suspensão.",
    "Para remover uma oficina definitivamente, abra Gerenciar licença e escolha Excluir oficina. Confira o número e digite o nome. Para interromper o acesso sem perder os dados, use Suspender acesso.",
    "Para mudar o preço geral, abra Licenças no menu do perfil, confira o valor e toque em Salvar mensalidade. A mudança vale para todas as oficinas.",
  ],
  [
    "excecao",
    "Autorizar uma avaliação excepcional",
    "Em Licenças, abra Liberar avaliação em celular compartilhado. Confira o e-mail do novo administrador e toque em Liberar uma avaliação.",
    "Avise que o cadastro deve ser feito em até uma hora. As 24 horas começam ao concluir o cadastro.",
  ],
  [
    "versao",
    "Controlar a atualização obrigatória",
    "Em Licenças, confira a versão mínima e o link do APK. Teste o download e o login na versão nova antes de exigir a atualização.",
    "Só use Salvar versão mínima depois de conferir os dados. Elevar o mínimo pode bloquear versões antigas e acessos sem identificação.",
  ],
];

const mecanico = [
  [
    "contato",
    "Configurar o WhatsApp profissional",
    "Em Cadastros da oficina, abra WhatsApp profissional e informe seu número com DDD.",
    "Se quiser receber mensagens dos clientes que atendeu, marque a autorização e toque em Salvar contato profissional. Ao alterar o número, confirme a autorização novamente.",
    "Para retirar a autorização, desmarque e salve. O administrador configura o WhatsApp da oficina para orçamentos.",
  ],
  [
    "custos",
    "Calcular a hora de trabalho",
    "Abra Precificação de Serviços e toque em Editar custos. Substitua os exemplos pelos horários, despesas mensais e produtividade da oficina.",
    "Confira os cálculos e toque em Confirmar custos, jornada e produtividade.",
    "Simule o serviço com o tempo e a margem desejados. Confira o preço antes de usar Salvar no catálogo.",
  ],
  [
    "catalogo",
    "Cadastrar serviços e peças",
    "Em Cadastros da oficina, abra Serviços e peças. Confira o catálogo antes de adicionar um item.",
    "Informe nome, tipo, categoria e preço. Toque em Adicionar ao catálogo. Para alterar um item existente, use Editar e Salvar alterações.",
  ],
  [
    "precos",
    "Editar revisões e mão de obra",
    "Abra Cadastros da oficina e toque em Revisões/Mão de obra, ao lado de Serviços e peças.",
    "Em Serviço ou revisão, escolha o item. Confira o valor atual e digite o novo Preço para o cliente (R$).",
    "Toque em Salvar preço, aguarde a confirmação e repita para os demais itens. A alteração substitui a referência só nesta oficina.",
    "No menu do perfil, abra Visão do cliente e confira a Tabela de serviços. Use Voltar ao diagnóstico para retornar.",
  ],
  [
    "clientes",
    "Cadastrar um cliente",
    "Entre em Cadastros da oficina.",
    ...cadastrar.slice(2),
  ],
  [
    "diagnostico",
    "Consultar uma falha",
    "Abra Diagnóstico, escolha o fabricante e depois o modelo. Digite o código exibido no painel e toque em Consultar código.",
    "Confira se o resultado corresponde ao veículo. Para consultar outras fichas, abra Explorar catálogo de códigos.",
  ],
  [
    "modelo",
    "Solicitar um modelo ausente",
    "Em Diagnóstico, abra Não encontrou seu modelo? e informe a marca e o modelo. Acrescente uma mensagem se desejar.",
    "Toque em Abrir WhatsApp principal e confira o texto. Anexe na conversa fotos legíveis da etiqueta da controladora e do motor. Se possível, inclua uma foto do veículo inteiro antes de enviar.",
  ],
  [
    "testes",
    "Registrar e consultar testes",
    "Abra Novo teste ou toque em Registrar teste no diagnóstico. Confira o veículo e a falha.",
    "Descreva o procedimento, o resultado observado e a conclusão. Registre as evidências disponíveis e toque em Registrar teste.",
    "Abra Histórico de testes para consultar o registro.",
  ],
  [
    "orcamento",
    "Preparar um orçamento",
    "Abra Orçamento e escolha o cliente. Adicione os serviços e peças, confira quantidades, preços e o total no resumo.",
    "Use Enviar orçamento por WhatsApp e confira o destinatário e a mensagem antes do envio. É preciso ter um telefone cadastrado.",
    "Para entregar uma cópia, escolha Imprimir / salvar PDF.",
  ],
  [
    "atendimentos",
    "Atualizar um atendimento",
    "Em Atendimentos, confira fabricante, modelo, código e problema relatado. Selecione o estado correspondente à execução do serviço.",
    "Depois de concluir, registre também o serviço em Cadastros da oficina, na aba Clientes, para aparecer no histórico do cliente.",
  ],
  acesso,
  gerenciar,
  [
    "estudo",
    "Consultar o material técnico",
    "Abra Trilha do Conhecimento para escolher uma aula. Na Biblioteca Técnica, selecione o material desejado.",
    "Para revisar o cálculo dos preços, procure Guia para mecânicos na biblioteca.",
  ],
];

const cliente = [
  [
    "senha",
    "Criar sua senha",
    "Entre com o usuário e a senha temporária fornecidos pela oficina. Crie uma senha pessoal com pelo menos oito caracteres e repita para confirmar.",
    "Toque em Salvar senha. Entre novamente com o mesmo usuário e a nova senha. Se perder o acesso, peça à oficina uma nova senha temporária.",
  ],
  [
    "dados",
    "Conferir seu cadastro",
    "No topo da Tabela de serviços, confira a oficina, seu nome e o veículo. Se algo estiver incorreto, peça à oficina para corrigir o cadastro.",
    "Use Atualizar dados no fim da tela para carregar alterações. Termine de conferir seu pedido antes de atualizar, pois a seleção será apagada.",
  ],
  [
    "historico",
    "Consultar serviços realizados",
    "Abra Meus serviços. Confira a descrição, a data e o veículo de cada registro.",
    "Para perguntar sobre um serviço específico, use o botão de contato daquele registro. Se faltar um serviço, peça à oficina para conferir o histórico.",
  ],
  [
    "tabela",
    "Consultar preços e revisões",
    "Confira os Serviços da oficina. Para consultar uma revisão, abra Plano de revisões e toque na seta para ver os detalhes.",
    "Compare os prazos e valores. Para escolher itens avulsos, consulte os serviços individuais.",
  ],
  [
    "pedido",
    "Juntar serviços em uma mensagem",
    "Marque a caixa ao lado de um serviço ou revisão. Quando aparecer a pergunta, toque em Adicionar mais serviços para continuar escolhendo.",
    "Desmarque um item para removê-lo. Use Ver pedido ou Conferir mensagem do WhatsApp para revisar a lista e o total estimado.",
    "Use Voltar à tabela para ajustar a seleção ou Limpar seleção para recomeçar.",
  ],
  [
    "mecanico",
    "Falar com o mecânico",
    "Na prévia da mensagem, escolha o mecânico se houver mais de um. Confira o último serviço indicado e toque no botão com o nome do profissional.",
    "Para uma dúvida sem pedido, use o botão de contato no topo da tela. Se o contato direto estiver indisponível, use o da oficina quando oferecido.",
    "Confira o destinatário e o texto no WhatsApp. Só toque em enviar quando estiver pronto.",
  ],
  [
    "orcamento",
    "Pedir orçamento à oficina",
    "Toque em Solicitar orçamento para abrir o WhatsApp comercial. Informe o veículo e os serviços desejados e envie a mensagem.",
    "Aguarde a confirmação de preço e disponibilidade. A seleção na tabela não agenda o serviço. Se o botão não aparecer, peça à oficina o contato comercial.",
  ],
  [
    "sair",
    "Proteger sua conta",
    "Guarde sua senha em local seguro e não a compartilhe com outras pessoas.",
    "Em um aparelho compartilhado, toque em Sair da conta ao terminar e confira se a tela de login voltou.",
  ],
];

export function guiaDoPerfil(usuario) {
  if (usuario.perfil === "cliente") return { nome: "cliente", etapas: cliente };
  if (usuario.perfil === "mecanico")
    return {
      nome: "mecânico",
      etapas: usuario.superAdmin ? mecanico.slice(1) : mecanico,
    };
  return {
    nome: "administrador",
    etapas: usuario.superAdmin ? [...administrador, ...gestao] : administrador,
  };
}

export function chaveGuia(u) {
  return ["guia", u.oficina_id, u.id, u.perfil].join(":");
}
