const chave = "ediagnostico-token";
window.suporteAvaliacaoDemo = "https://wa.me/5511919621788";
const anterior = "demo-oficina-" + instancia;
const token = localStorage.getItem(chave);
document.title = "Demonstração local · E-Diagnóstico";
const painel = document.createElement("aside");
painel.id = "modo-demonstracao";
painel.innerHTML = `<style>
#modo-demonstracao{padding:12px 16px;background:#192d42;color:#eff7ff;border-bottom:1px solid #506780;text-align:center;font:15px/1.45 system-ui}
#modo-demonstracao strong{color:#b7f36b}
#modo-demonstracao p{margin:4px auto;max-width:720px;color:#d3e1ee}
#modo-demonstracao button{margin:6px 4px 0;padding:9px 14px;min-height:44px;border:1px solid #a6c3df;border-radius:10px;background:#102035;color:#fff;font:inherit;font-weight:600;cursor:pointer}
#modo-demonstracao button:hover{background:#27435e}
</style><strong>Demonstração local · Dados temporários</strong><p></p><div></div><span role="status"></span>`;
document.body.prepend(painel);
const dica = painel.querySelector("p");
function botao(nome, acao) {
  const b = document.createElement("button");
  b.textContent = nome;
  b.onclick = async () => {
    b.disabled = true;
    try {
      await acao();
    } catch {
      painel.querySelector("span").textContent =
        " Não foi possível concluir. Atualize a página e tente novamente.";
    } finally {
      b.disabled = false;
    }
  };
  painel.querySelector("div").append(b);
}
async function executar(acao) {
  const r = await fetch("/demo/" + acao, {
    method: "POST",
    headers: { "X-Demo": instancia, Authorization: "Bearer " + (token || "") },
  });
  if (!r.ok) throw Error();
  return r;
}
function entrar(valor) {
  localStorage.setItem(chave, valor);
  location.reload();
}
const emailsAtivos = fetch("/api/assinatura")
  .then(r => r.json())
  .then(d => d.confirmarEmail === true)
  .catch(() => false);
async function iniciar() {
  const r =
    token &&
    (await fetch("/api/auth/acesso", {
      headers: { Authorization: "Bearer " + token },
    }));
  const u = r?.ok ? (await r.json()).usuario : null;
  if (u?.superAdmin) {
    dica.textContent =
      "Abra Oficinas, escolha a oficina de teste e toque em Gerenciar licença. Use Renovar por 1 mês para simular a confirmação do Pix. Não há cobrança.";
    if (sessionStorage.getItem(anterior))
      botao("Voltar à oficina de teste", () => {
        const salvo = sessionStorage.getItem(anterior);
        sessionStorage.removeItem(anterior);
        entrar(salvo);
      });
    return;
  }
  if (!token) {
    dica.textContent =
      "Use dados fictícios. Cadastre uma oficina, crie os dois usuários e entre como administrador. Este celular simulado permite uma única avaliação de 24 horas.";
  } else if (r.status === 402) {
    dica.textContent =
      "Acesso bloqueado. Entre como Super Administrador de teste para liberar a oficina sem fazer um Pix.";
  } else if (u?.plano === "avaliacao" && u.perfil === "admin") {
    dica.textContent =
      "Oficina #" +
      u.oficina_id +
      " · " +
      u.oficina +
      ". Simule o fim das 24 horas para testar o bloqueio.";
    if (await emailsAtivos) botao("Simular aviso de vencimento", async () => {
      if (
        !confirm(
          "Reduzir a avaliação de teste para no máximo duas horas e gerar o aviso?",
        )
      )
        return;
      await executar("aviso");
      location.reload();
    });
    botao("Simular vencimento das 24 horas", async () => {
      if (
        !confirm(
          "Encerrar agora a avaliação da oficina de teste #" +
            u.oficina_id +
            "?",
        )
      )
        return;
      await executar("vencer");
      location.reload();
    });
  } else {
    dica.textContent =
      u?.plano === "mensal"
        ? "Acesso liberado · Licença mensal de teste. Nenhum pagamento foi feito."
        : "Para simular o vencimento, entre com o administrador da oficina de teste.";
  }
  botao("Entrar como Super Administrador de teste", async () => {
    const resposta = await executar("gestor");
    if (token) sessionStorage.setItem(anterior, token);
    entrar((await resposta.json()).token);
  });
}
iniciar().catch(() => {
  dica.textContent = "Falha ao consultar a demonstração. Atualize a página.";
});

// A sessão de teste fica somente na memória desta operação. O cadastro segue
// montado na página, sem gravar nomes ou senhas no armazenamento do navegador.
window.abrirLiberacaoDemo = (email) =>
  new Promise((resolver) => {
    const dialog = document.createElement("dialog");
    dialog.className = "guia-perfil";
    dialog.setAttribute("aria-labelledby", "titulo-liberacao-demo");
    dialog.innerHTML = `<div class="entrada">
      <small>Super Administrador · Demonstração local</small>
      <h1 id="titulo-liberacao-demo">Liberar uma avaliação</h1>
      <label>E-mail do novo administrador<input type="email" readonly /></label>
      <p>Esta autorização vale para um cadastro neste celular durante uma hora. As 24 horas começam quando o cadastro for concluído.</p>
      <p role="alert" hidden></p>
      <button type="button" class="principal-acesso">Autorizar avaliação</button>
      <button type="button" style="margin-bottom:20px">Voltar ao cadastro</button>
    </div>`;
    dialog.querySelector("input").value = email;
    const [autorizar, cancelar] = dialog.querySelectorAll("button");
    const erro = dialog.querySelector('[role="alert"]');
    cancelar.onclick = () => dialog.close();
    dialog.oncancel = (e) => {
      if (autorizar.disabled) e.preventDefault();
    };
    dialog.onclose = () => {
      dialog.remove();
      resolver(dialog.returnValue === "liberada");
    };
    autorizar.onclick = async () => {
      autorizar.disabled = cancelar.disabled = true;
      erro.hidden = true;
      try {
        const gestor = await (await executar("gestor")).json();
        const resposta = await fetch("/api/licencas/excecoes", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + gestor.token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email }),
        });
        if (!resposta.ok) throw Error();
        dialog.close("liberada");
      } catch {
        erro.textContent =
          "Não foi possível autorizar. Confira a conexão e tente novamente.";
        erro.hidden = false;
        autorizar.disabled = cancelar.disabled = false;
      }
    };
    document.body.append(dialog);
    dialog.showModal();
  });

// Os textos contêm dados digitados na demonstração. Use somente textContent.
window.abrirEmailsDemo = abrirCaixa;
emailsAtivos.then(ativo => {
  if (ativo) botao("E-mails de teste", abrirCaixa);
});
async function abrirCaixa() {
  const dialog = document.createElement("dialog");
  dialog.className = "guia-perfil";
  dialog.setAttribute("aria-label", "E-mails de teste");
  dialog.innerHTML = `<div class="entrada"><h2>E-mails de teste</h2>
    <p>Caixa local compartilhada. Use apenas dados fictícios. Nenhuma mensagem sai deste computador.</p>
    <button type="button">Atualizar mensagens</button>
    <div aria-live="polite"></div>
    <footer><button class="principal-acesso" type="button">Voltar ao aplicativo</button></footer></div>`;
  const [atualizar, sair] = dialog.querySelectorAll("button");
  const lista = dialog.querySelector("[aria-live]");
  async function carregar() {
    atualizar.disabled = true;
    try {
      const emails = await (await executar("emails")).json();
      lista.replaceChildren();
      if (!emails.length)
        lista.textContent = "Nenhuma mensagem recebida ainda.";
      emails.forEach(({ subject, text, to }, i) => {
        const item = document.createElement("details");
        item.open = i === 0;
        const assunto = document.createElement("summary");
        assunto.textContent = subject;
        const mensagem = document.createElement("p");
        mensagem.style.whiteSpace = "pre-line";
        const link = text.match(
          /http:\/\/127\.0\.0\.1:51(?:8[67]|9[67])\/redefinir-senha#token=[0-9a-f]{64}/,
        )?.[0];
        mensagem.textContent =
          "Para " + to + "\n\n" + (link ? text.replace(link, "") : text);
        item.append(assunto, mensagem);
        if (link && new URL(link).origin === location.origin) {
          const a = document.createElement("a");
          a.href = link;
          a.textContent = "Redefinir senha";
          item.append(a);
        }
        lista.append(item);
      });
    } catch {
      lista.textContent = "Não foi possível consultar a caixa local.";
    } finally {
      atualizar.disabled = false;
    }
  }
  atualizar.onclick = carregar;
  sair.onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
  await carregar();
}
