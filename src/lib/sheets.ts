import path from "node:path";
import fs from "node:fs";
import { bandeiraLigada } from "./bandeiras";
import type { BetItem } from "./types";
import {
  abaDoMesAtual,
  abasRecentes,
  ABA_TODOS,
  ehAbaDeMes,
  ID_DA_PLANILHA,
  ordemDaAba,
} from "./constants";
import { computeStatsFromBets } from "./stats";
import {
  lerAbaPublica,
  type LeituraPublica,
  type MotivoDeFalha,
} from "./planilhaPublica";
import { GRUPO_PADRAO, GRUPOS, type Grupo, type IdGrupo } from "./grupos";
import { causaDaLeitura, FalhaDeLeitura } from "./falhaDeLeitura";
import {
  COLUNAS_DE_STAKE,
  COLUNAS_ESPERADAS,
  linhasParaBets,
  localizarCabecalho,
  mapaDeCabecalho,
  ordenarApostas,
  type MapaDeColunas,
} from "./linhas";

export { computeStatsFromBets };

/**
 * Parsing e ordenacao moram em linhas.ts, que nao carrega googleapis nem
 * node:fs. O motivo era o painel-ponte do Apps Script, que compilava aquele
 * arquivo e saiu na #309; a separação fica porque função pura se testa sem
 * planilha nem credencial.
 *
 * Seguem reexportados aqui porque meio projeto (e o teste) os importa deste
 * caminho.
 */
export {
  parseCurrency,
  parseOdd,
  parseResultado,
  linhasParaBets,
  ordenarApostas,
} from "./linhas";

// A planilha do grupo é pública; o ID não é segredo e vai como padrão para
// que o site funcione sem nenhuma configuração. O padrão vem de
// `ID_DA_PLANILHA` e não datilografado aqui, para o link publicado e a leitura
// serem a mesma planilha por construção (#320).
/**
 * Lê, confere e normaliza um ID de planilha vindo do painel da Vercel (#331).
 *
 * De seis variáveis de ambiente que `src/lib` lê, uma era peneirada. Esta é a
 * terceira a ganhar peneira, e o defeito dela tem uma marca própria: **ele faz
 * a tela acusar a coisa errada**.
 *
 * O ID ia cru para `urlCsvDaAba`. Um espaço ou `\n` colado no fim — o que uma
 * caixa de texto de painel produz com facilidade — e o gviz responde HTML; a
 * leitura cai em `motivo: "nao-publica"`, e a tela diz que **a planilha não está
 * compartilhada**. Quem for conferir vai mexer na permissão da planilha, que
 * está certa. O diagnóstico errado custa mais caro que a falha.
 *
 * ## Recusar e voltar ao padrão, e não estourar
 *
 * `enderecoDoSite` estoura, e lá está certo: endereço errado vira canônico
 * errado indexado. Aqui o padrão é a planilha que o site **publica**
 * (`ID_DA_PLANILHA`), então recusar o valor torto deixa o site mostrando dado
 * verdadeiro, da planilha que o visitante pode conferir. Estourar derrubaria o
 * deploy por causa de um `\n`.
 *
 * E voltar ao padrão não é conserto silencioso: o aviso logo abaixo já existe
 * para o caso de os dois lados discordarem, e este aqui nomeia a variável e
 * mostra o valor que veio.
 *
 * ## A forma, e o erro de digitação que ela nomeia
 *
 * ID de planilha do Google é só letra, dígito, `-` e `_`. Então
 * `encodeURIComponent` sobre um ID válido não muda nada — ele está em
 * `urlCsvDaAba` como cerca, não como conserto.
 *
 * O caso que vale nomear é colar o **endereço inteiro** da planilha no lugar do
 * ID, que é o que a pessoa tem na barra do navegador quando vai copiar. Aí o
 * aviso diz isso, em vez de dizer "forma inválida".
 */
export function idDePlanilha(bruto: string | undefined, variavel: string): string | null {
  const valor = (bruto ?? "").trim();
  if (!valor) return null;

  if (/^[A-Za-z0-9_-]{20,}$/.test(valor)) return valor;

  const dentroDeUmEndereco = valor.match(/\/d\/([A-Za-z0-9_-]{20,})/);
  if (dentroDeUmEndereco) {
    console.warn(
      `[planilha] ${variavel} recebeu o endereço inteiro, e não o ID — ` +
        `use só "${dentroDeUmEndereco[1]}". Ignorando o valor.`
    );
    return null;
  }

  console.warn(
    `[planilha] ${variavel} não tem forma de ID de planilha — veio "${valor}". ` +
      "Ignorando o valor: sem isto o gviz responde HTML e a tela acusa que a " +
      "planilha não está compartilhada, que não é o problema."
  );
  return null;
}

const SPREADSHEET_ID =
  idDePlanilha(process.env.GOOGLE_SPREADSHEET_ID, "GOOGLE_SPREADSHEET_ID") ??
  ID_DA_PLANILHA;

/*
 * O único estado em que os dois lados discordam, e o aviso que faltava.
 *
 * `GOOGLE_SPREADSHEET_ID` definida para outra planilha é configuração válida:
 * o site lê aquela. O que não é válido é ninguém saber que o link publicado
 * continua apontando para esta — em cinco superfícies, uma delas os termos de
 * uso.
 *
 * `warn` e não `error` de propósito: nada falhou. O site funciona, soma certo
 * e desenha certo. O defeito é só que o convite a conferir leva a outro lugar.
 */
if (SPREADSHEET_ID !== ID_DA_PLANILHA) {
  console.warn(
    `[planilha] lendo ${SPREADSHEET_ID}, mas o site publica o link de ${ID_DA_PLANILHA}. ` +
      "Quem clicar para conferir linha a linha vai para outra planilha."
  );
}

/**
 * A planilha de cada grupo (#72).
 *
 * A do gratuito tem padrão, como sempre teve. A do Sigma só existe quando
 * alguém configura `GOOGLE_SPREADSHEET_ID_SIGMA`; sem ela o grupo fica
 * desligado, e o site segue exatamente como antes.
 */
function planilhaDoGrupo(grupo: IdGrupo): string | null {
  if (grupo === "sigma") {
    return idDePlanilha(
      process.env.GOOGLE_SPREADSHEET_ID_SIGMA,
      "GOOGLE_SPREADSHEET_ID_SIGMA"
    );
  }
  return SPREADSHEET_ID;
}

/**
 * Os grupos que o site oferece: os que têm planilha. No modo demonstração,
 * os dois, para o seletor e o atraso poderem ser vistos e testados.
 */
export function gruposDisponiveis(): Grupo[] {
  return GRUPOS.filter((g) => USANDO_MOCK || planilhaDoGrupo(g.id) !== null);
}

/**
 * A planilha do grupo, ou falha.
 *
 * O `throw` fica, e não é zelo: é ele que estreita `string | null` para
 * `string`, e sem ele a alternativa seria ler a planilha do gratuito sob o nome
 * do pago — o defeito que o comentário da rota de apostas diz que nunca pode
 * acontecer.
 *
 * Hoje ele é inalcançável de fora, porque as duas rotas resolvem o grupo por
 * `gruposDisponiveis()` e respondem 404 antes de chegar aqui. Mas há uma
 * divergência de propósito embaixo: `gruposDisponiveis()` devolve o sigma sob
 * `USANDO_MOCK` mesmo sem a planilha dele configurada, e esta função lança. O
 * que esconde a divergência é só a ORDEM das checagens na rota.
 *
 * A frase que havia aqui virou **detalhe de log** (#176): quem visita não
 * configura grupo, e `indisponivel` é o que ele precisa ler.
 */
function planilhaObrigatoria(grupo: IdGrupo): string {
  const planilha = planilhaDoGrupo(grupo);
  if (!planilha) {
    throw new FalhaDeLeitura(
      { causa: "indisponivel" },
      `grupo "${grupo}" sem planilha configurada`
    );
  }
  return planilha;
}

/** De onde a credencial vem, quando vem. */
type Credencial = { inline: string } | { arquivo: string };

/**
 * A credencial configurada, ou nada — e aí caímos na leitura pública.
 *
 * Devolve o VALOR, e não um booleano, de propósito (#176). Antes eram duas
 * funções conferindo as mesmas fontes na mesma ordem: esta dizia "tem" e
 * `buildAuth` ia conferir outra vez para descobrir qual. A segunda checagem era
 * inalcançável pela pré-condição da primeira, e a frase que ela lançava —
 * "Credenciais do Google ausentes. Defina GOOGLE_SERVICE_ACCOUNT_JSON…" —
 * era um caminho morto com o nome de uma variável de ambiente dentro, a um
 * salto da tela.
 *
 * ## São duas fontes, e não três
 *
 * A terceira era `../extrator/credenciais.json`, e ela saiu na #334. O
 * `process.cwd()` aqui é a raiz do repositório, então aquele caminho resolvia
 * para **dentro da pasta pessoal** de quem rodava — pasta de outro projeto, de
 * outra época, que não existe nesta máquina e não estava documentada no
 * `.env.example`, no `README.md` nem em lugar nenhum.
 *
 * Caminho que depende de pasta fora do repositório, sem documentação, funciona
 * na máquina de uma pessoa e em nenhuma outra — e criar a pasta vizinha mudava
 * o comportamento local sem uma linha de aviso. Quem precisar dela usa a
 * variável de ambiente, que é o que o `.env.example` descreve.
 */
const ARQUIVO_DE_CREDENCIAL = "credenciais.json";

/** A frase que já foi dita, para ela sair uma vez por processo e não por leitura. */
const fonteJaDita = new Set<string>();

/**
 * Diz no log de qual fonte a credencial veio, ou que não veio.
 *
 * Porque o que ela decide é o **caminho de leitura inteiro**, e não um detalhe:
 * com credencial, as abas saem de `spreadsheets.get` e as linhas de
 * `values.get`; sem ela, as abas saem de sondagem em `getAvailableTabsPublico`
 * e as linhas da leitura pública pelo gviz. São dois códigos diferentes lendo
 * a mesma planilha, e até a #334 nada dizia qual estava no ar.
 *
 * Numa máquina com `credenciais.json` o site roda pela API; no CI e na
 * produção, pela leitura pública. Diferença de descoberta de aba ou de parse
 * que exista só num dos dois não aparecia para quem desenvolve.
 *
 * Uma vez por processo, e por **frase**: se a fonte mudar no meio — arquivo
 * criado, variável posta — a mudança aparece, em vez de ficar calada porque
 * algo já tinha sido dito.
 *
 * `warn` e não `error` porque nada falhou, como em
 * `avisarSeOLucroNaoVemDaPlanilha`. E aqui, e não num módulo compartilhado,
 * porque este arquivo importa `node:fs` e nunca entra em bundle de navegador.
 */
function dizerAFonte(cred: Credencial | null): void {
  const frase = !cred
    ? `sem credencial — leitura pública pelo gviz (nem GOOGLE_SERVICE_ACCOUNT_JSON nem ${ARQUIVO_DE_CREDENCIAL})`
    : "inline" in cred
      ? "credencial de GOOGLE_SERVICE_ACCOUNT_JSON — leitura pela API"
      : `credencial de ${ARQUIVO_DE_CREDENCIAL} — leitura pela API`;

  if (fonteJaDita.has(frase)) return;
  fonteJaDita.add(frase);
  console.warn(`[planilha] ${frase}`);
}

function credencialConfigurada(): Credencial | null {
  const inline = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  const arquivo = path.resolve(process.cwd(), ARQUIVO_DE_CREDENCIAL);
  const cred: Credencial | null = inline
    ? { inline }
    : fs.existsSync(arquivo)
      ? { arquivo }
      : null;

  dizerAFonte(cred);
  return cred;
}

/** Modo demonstração explícito — nunca é ativado por falha. */

/**
 * Lê o modo demonstração (#331, #368).
 *
 * A #331 pediu peneira que "normaliza o que dá e reclama no log do que não dá".
 * O #367 entregou a segunda metade: `NEXT_PUBLIC_USE_MOCK=true` passou a
 * reclamar, mas continuava **desligando**, porque a comparação era `=== "1"`. O
 * ambiente servia dado real acreditando estar em demonstração, e sem o aviso na
 * tela, porque o modo nem ligava.
 *
 * A #368 é a primeira metade, e ela esperou uma decisão que não era técnica.
 * Aceitar `true` muda o que a **produção** faz, e isso não se mede de fora:
 * `https://geogetips.com/api/bets` devolver `isMock: false` diz que o modo está
 * desligado, e **não** diz se a variável está ausente ou posta com um valor que
 * ninguém daqui lê. Se estivesse posta como `true`, aceitá-la acenderia a faixa
 * de demonstração no site que está no ar.
 *
 * O Carlos leu o painel da Vercel: a variável **não existe** em produção. Com
 * isso o conserto deixou de ser cego.
 *
 * ## Por que isto é delegação, e não uma lista daqui
 *
 * Enquanto esta função recusava `true` e `src/lib/bandeiras.ts` aceitava, eram
 * duas regras diferentes de propósito, e estava escrito nos dois lados para
 * ninguém unificá-las por parecer limpeza. A #368 apagou a diferença — manter
 * duas listas iguais passaria a ser a duplicação de verdade.
 *
 * O que a delegação **não** podia perder é o que só a mensagem daqui tinha: a
 * etiqueta `[demonstração]` no log, que é por onde se procura, e a frase que diz
 * a consequência — o site serve dado real. Vão no terceiro argumento, e têm
 * teste próprio, porque sem ele a unificação as apagaria calada.
 *
 * ## As três respostas
 *
 * - `1`, `true`, `yes`, `on`, `sim`: liga, calado.
 * - vazio, `0`, `false`, `no`, `off`, `nao`, `não`: desliga, calado. Quem
 *   escreve um destes quer desligar, e não há nada a avisar.
 * - qualquer outra coisa: desliga e **reclama**, nomeando a variável, mostrando
 *   o valor, dizendo que o site serve dado real e como se liga.
 *
 * Desligar é a direção segura para valor que não se entende: dado de
 * demonstração num site público é pior que dado real num ambiente que queria
 * demonstração.
 */
export function modoDemonstracao(bruto: string | undefined, variavel: string): boolean {
  return bandeiraLigada(bruto, variavel, {
    etiqueta: "demonstração",
    consequencia: "o site serve dado real",
  });
}

export const USANDO_MOCK = modoDemonstracao(
  process.env.NEXT_PUBLIC_USE_MOCK,
  "NEXT_PUBLIC_USE_MOCK"
);

const SCOPES = ["https://www.googleapis.com/auth/spreadsheets.readonly"];

/**
 * O pacote googleapis é pesado e só serve ao caminho com service account.
 * Importado no topo, era carregado em todo cold start da API, da home e da
 * imagem de preview — inclusive no modo padrão, que lê a planilha pública e
 * nunca o usa.
 */
async function carregarGoogle() {
  const { google } = await import("googleapis");
  return google;
}

/**
 * Credenciais: variável de ambiente em produção (serverless não tem disco),
 * arquivo local como conveniência de desenvolvimento.
 */
/**
 * A autenticação, a partir da credencial que `credencialConfigurada` já achou.
 *
 * Recebe o valor em vez de reconferir o disco: é o que apagou o caminho morto.
 * E o `throw` do JSON malformado fica — credencial quebrada engolida em
 * silêncio cairia na leitura pública sem ninguém saber que a conta de serviço
 * parou de valer. O que mudou é o canal: a causa vai num campo e o nome da
 * variável fica no `message`, que é a linha do log e nunca é serializada.
 */
async function buildAuth(cred: Credencial) {
  const google = await carregarGoogle();

  if ("inline" in cred) {
    let credentials: Record<string, unknown>;
    try {
      credentials = JSON.parse(cred.inline);
    } catch {
      throw new FalhaDeLeitura(
        { causa: "configuracao" },
        "GOOGLE_SERVICE_ACCOUNT_JSON existe mas não é um JSON válido"
      );
    }
    return new google.auth.GoogleAuth({ credentials, scopes: SCOPES });
  }

  return new google.auth.GoogleAuth({ keyFile: cred.arquivo, scopes: SCOPES });
}

async function getSheetsClient(cred: Credencial) {
  const google = await carregarGoogle();
  return google.sheets({ version: "v4", auth: await buildAuth(cred) });
}

// Cache em memória. Em serverless cada instância tem o seu; a rota de API
// complementa com revalidate para o cache compartilhado do Next.
// As duas chaves levam a planilha: cada grupo tem a sua, e o cache de uma não
// pode responder pela outra.
const cacheTabs = new Map<string, { tabs: string[]; timestamp: number }>();
const cacheBetsPerTab = new Map<string, { data: BetItem[]; timestamp: number }>();

const TTL_MES_ATUAL = 15 * 1000;
const TTL_MES_PASSADO = 5 * 60 * 1000;

/**
 * Por quanto tempo a lista de abas vale.
 *
 * Aba nova nasce uma vez por mês. Com 60 s, cada minuto de tráfego pagava uma
 * varredura inteira da planilha para redescobrir a mesma lista. Cinco minutos
 * é tempo de sobra para a aba do mês novo aparecer no site e corta a conversa
 * com o Google por cinco.
 */
const TTL_LISTA_DE_ABAS = 5 * 60 * 1000;

/**
 * Quantos meses seguidos sem aba antes de parar de procurar.
 *
 * Três buracos seguidos significam que a planilha acabou ali — não que exista
 * um mês solto mais atrás. Dois seriam apertado demais: basta uma pausa de fim
 * de ano para cortar o histórico no meio.
 *
 * O corte só conta **depois** que a primeira aba apareceu. Enquanto nenhuma
 * apareceu, os vazios são a pausa do grupo, não o fim da planilha — e essa
 * distinção não é teórica: o grupo parou de registrar em 25/09/2026 e, pela
 * regra antiga, em 01/12 a varredura morreria em dezembro, novembro e outubro
 * sem nunca sondar setembro. Devolveria lista vazia com seis meses de dados na
 * planilha, e a tela acusaria o compartilhamento de uma planilha pública.
 */
const MESES_VAZIOS_PARA_PARAR = 3;

/**
 * Quantas abas são sondadas de uma vez.
 *
 * A varredura custa uma requisição por mês sondado, e elas vão em paralelo
 * dentro do lote. Lote grande demais desperdiça requisição depois do fim da
 * planilha; pequeno demais multiplica as rodadas e a espera. Doze cobre um ano
 * por rodada.
 */
const LOTE_DE_SONDAGEM = 12;

/**
 * Teto de segurança, em meses.
 *
 * Nunca deveria ser alcançado — a regra dos três meses vazios para antes. Ele
 * existe para que um erro de sondagem que devolva "existe" para tudo não vire
 * uma varredura infinita.
 */
const LIMITE_DE_MESES = 120;

/**
 * Anda para trás a partir do mês atual, mês a mês, e para em uma de duas
 * condições: `MESES_VAZIOS_PARA_PARAR` seguidos sem aba **depois** de já ter
 * achado alguma, ou um lote inteiro sem achar nada.
 *
 * Substituiu um `abasRecentes(18)` de tamanho fixo. O problema daquele não era
 * custo, era **perda silenciosa**: o grupo começou em agosto de 2025, e a
 * partir de fevereiro de 2027 o mês mais antigo sairia da janela. Sumiria do
 * histórico, deixaria de ser somado na visão de todos os meses, e o
 * consolidado encolheria sozinho sem nada na tela dizendo por quê.
 *
 * Recebe a sondagem por parâmetro para poder ser testada sem rede.
 */
export async function descobrirAbas(
  existe: (aba: string) => Promise<boolean>,
  ref: Date = new Date()
): Promise<string[]> {
  const encontradas: string[] = [];
  let vaziosSeguidos = 0;

  for (let inicio = 0; inicio < LIMITE_DE_MESES; inicio += LOTE_DE_SONDAGEM) {
    const lote = abasRecentes(inicio + LOTE_DE_SONDAGEM, ref).slice(inicio);
    const resultados = await Promise.all(lote.map(existe));

    for (let i = 0; i < lote.length; i++) {
      if (resultados[i]) {
        encontradas.push(lote[i]);
        vaziosSeguidos = 0;
        continue;
      }
      vaziosSeguidos += 1;
      if (encontradas.length > 0 && vaziosSeguidos >= MESES_VAZIOS_PARA_PARAR) {
        return encontradas;
      }
    }

    // Um lote inteiro sondado sem achar nada é o contrapeso: tolerar a pausa
    // do grupo não pode virar licença para varrer dez anos toda vez que a
    // planilha não responde. Um ano sem nenhuma aba e a procura acaba aqui.
    if (encontradas.length === 0) return encontradas;
  }

  return encontradas;
}

/**
 * Quantas vezes a sondagem tenta antes de desistir.
 *
 * A varredura dispara `LOTE_DE_SONDAGEM` requisições em paralelo, que é
 * justamente a forma que mais provoca resposta 429 do gviz — falha isolada não
 * é rara aqui.
 *
 * Eram duas, e duas **coladas** (#681): o laço chamava o leitor outra vez no
 * mesmo instante. Para `HTTP 429` isso já era pouco, e para `fetch failed` —
 * erro de conexão, antes de haver resposta — não era nada: a segunda tentativa
 * encontrava a mesma dúzia de handshakes em curso que derrubou a primeira. Na
 * prática era uma tentativa só, e um tropeço em qualquer das ~14 sondagens
 * matava a corrida inteira.
 *
 * O que consertou não foi o número, foi a **espera** entre elas. O número
 * acompanhou porque espaçar duas tentativas cobre menos tempo do que espaçar
 * quatro, e o custo só aparece em sondagem que vai falhar de qualquer forma.
 */
const TENTATIVAS_DE_SONDAGEM = 4;

/**
 * Espera antes de repetir, que dobra a cada tentativa: 250ms, 500ms, 1s.
 *
 * Uma sondagem condenada gasta 1,75s a mais antes de lançar, e as do lote
 * esperam em paralelo, não em fila. A que dá certo à segunda gasta 250ms.
 */
const ESPERA_DA_SONDAGEM_MS = 250;

// A frase por causa saiu daqui na #176: quem a monta é `src/texto/avisos.ts`,
// a partir da `CausaDeFalha` que `causaDaLeitura` devolve. Este arquivo passou
// a falar em código, e a frase só nasce na camada que a pessoa lê.

/**
 * Aba cujo cabeçalho não dá para entender.
 *
 * Isto **lança**, e é o ponto da mudança inteira: sem cabeçalho legível, a
 * alternativa seria adivinhar as posições e publicar números que ninguém
 * consegue conferir. A regra do projeto é que falha de leitura apareça como
 * falha, nunca como dado.
 */
function mensagemDeCabecalho(tab: string): string {
  // A lista sai de `linhas.ts`, que é quem decide os nomes. Datilografada
  // aqui, ela ficou meses nomeando TIPSTER e UNIDADES depois de a #199 eleger
  // ADM e STAKE_U — e esta frase **chega à tela**, pela cadeia do `throw`.
  const esperadas = COLUNAS_ESPERADAS.join(", ").replace(/, ([^,]+)$/, " e $1");
  return (
    `A aba "${tab}" não tem um cabeçalho reconhecível. ` +
    `São esperadas as colunas ${esperadas}, mais ${COLUNAS_DE_STAKE.join(" ou ")}.`
  );
}

/**
 * O núcleo da sondagem, sem rede: recebe o leitor **e a espera** por parâmetro,
 * como `descobrirAbas` recebe a sondagem, para poder ser testado.
 *
 * A espera entra por parâmetro pelo mesmo motivo que o leitor: sem isso, a
 * prova da #681 teria de dormir de verdade para medir o que mudou, ou teria de
 * presumir que a espera aconteceu.
 *
 * Só devolve `false` quando tem resposta definitiva de que a aba não existe.
 * Falha de leitura **lança**, e é de propósito: se virasse `false`, a varredura
 * a contaria como mês vazio, e três delas seguidas truncariam o histórico sem
 * nada na tela dizer por quê — a mesma perda silenciosa que a regra dos três
 * meses vazios existe para evitar.
 */
export async function sondarAba(
  aba: string,
  ler: () => Promise<LeituraPublica>,
  esperar: (ms: number) => Promise<void> = (ms) =>
    new Promise((pronto) => setTimeout(pronto, ms))
): Promise<boolean> {
  let ultima: { motivo: MotivoDeFalha; detalhe?: string } | undefined;

  for (let tentativa = 0; tentativa < TENTATIVAS_DE_SONDAGEM; tentativa++) {
    // Antes de repetir, e nunca antes da primeira nem depois da última: o laço
    // sai a seguir ao `ler` final, então aqui só se espera para tentar de novo.
    if (tentativa > 0) await esperar(ESPERA_DA_SONDAGEM_MS * 2 ** (tentativa - 1));
    const r = await ler();

    if (r.ok) return r.linhas.length > 0;
    // Resposta definitiva sobre a aba: ela não existe. Repetir não muda nada.
    if (r.motivo === "outro-mes") return false;

    ultima = { motivo: r.motivo, detalhe: r.detalhe };
    // Também definitiva, do outro lado: o gviz devolveu a página de login, e
    // a planilha vai continuar não compartilhada na segunda tentativa. Repetir
    // só dobraria as requisições do lote inteiro.
    if (r.motivo === "nao-publica") break;
  }

  console.error(
    `Sondagem da aba "${aba}" falhou depois de ${TENTATIVAS_DE_SONDAGEM} tentativas ` +
      `(${ultima?.motivo}): ${ultima?.detalhe ?? "sem detalhe"}`
  );
  throw new FalhaDeLeitura(
    causaDaLeitura(ultima?.motivo ?? "falhou", aba),
    `sondagem da aba "${aba}" falhou (${ultima?.motivo ?? "sem motivo"}): ` +
      (ultima?.detalhe ?? "sem detalhe")
  );
}

/** Sondagem de verdade: a aba existe e tem linha do mês que deveria conter. */
async function existeAbaPublica(planilha: string, aba: string): Promise<boolean> {
  const ordem = ordemDaAba(aba);
  if (ordem <= 0) return false;
  const mes = ordem % 100;
  const ano2 = Math.floor(ordem / 100) % 100;
  // O mês esperado não é zelo à toa: quando a aba não existe, o gviz devolve a
  // PRIMEIRA aba da planilha em vez de erro. Sem a conferência, a varredura
  // acharia que todos os meses existem.
  return sondarAba(aba, () => lerAbaPublica(planilha, aba, { mes, ano2 }));
}

/**
 * Abas via leitura pública. Como o gviz não erra em aba inexistente, cada
 * candidata dos últimos 18 meses é validada pelo conteúdo antes de entrar.
 */
function getAvailableTabsPublico(planilha: string): Promise<string[]> {
  return descobrirAbas((aba) => existeAbaPublica(planilha, aba));
}

/**
 * Das abas que a planilha tem, as que são mês — e diz quais não eram.
 *
 * Esta é a **única** porta por onde a lista de abas chega ao site: o seletor de
 * mês, o "All Months" e o `/api/resumo` saem todos de `getAvailableTabs`.
 * Filtrar aqui é o que impede que uma aba nova na planilha entre como mês em
 * três sítios ao mesmo tempo (#520).
 *
 * O caminho público não passa por aqui, e não precisa: ele sonda nomes de mês,
 * então só pode devolver mês.
 *
 * ## Por que avisa
 *
 * Porque o descarte certo e o descarte errado são indistinguíveis daqui. Uma
 * aba `ResumoGeral` descartada é o comportamento desejado; uma `Dezembro2026`,
 * escrita com quatro dígitos por engano, é um mês inteiro a sumir do site sem
 * ruído — e sumiço calado é pior do que o defeito que este filtro conserta.
 * Mesma escolha, e pelo mesmo motivo, do aviso de coluna que falta logo abaixo:
 * `warn` e não `error`, porque a leitura deu certo.
 */
export function soAsDeMes(abas: readonly string[], planilha: string): string[] {
  const descartadas = abas.filter((a) => !ehAbaDeMes(a));
  if (descartadas.length > 0) {
    console.warn(
      `[sheets] ${descartadas.length} aba(s) da planilha ${planilha} não são mês e ` +
        `ficaram de fora do site: ${descartadas.join(", ")}. Isto é o esperado para ` +
        `aba de resumo ou de configuração. Se alguma dessas devia ser um mês, o nome ` +
        `está fora do padrão — nome do mês em português mais dois dígitos, colados, ` +
        `como "Dezembro26".`
    );
  }
  return abas.filter((a) => ehAbaDeMes(a));
}

export async function getAvailableTabs(grupo: IdGrupo = GRUPO_PADRAO): Promise<string[]> {
  const planilha = planilhaObrigatoria(grupo);
  const now = Date.now();
  const emCache = cacheTabs.get(planilha);
  if (emCache && emCache.tabs.length > 0 && now - emCache.timestamp < TTL_LISTA_DE_ABAS) {
    return emCache.tabs;
  }

  const cred = credencialConfigurada();

  if (!cred) {
    // Chegar aqui com lista vazia só é possível depois de toda sondagem ter
    // respondido: as que falham lançam de dentro de `existeAbaPublica`. Então
    // a planilha respondeu, é legível, e simplesmente não tem aba de mês.
    const publicas = await getAvailableTabsPublico(planilha);
    if (publicas.length === 0) {
      throw new FalhaDeLeitura(
        { causa: "indisponivel" },
        "a planilha respondeu, mas não tem nenhuma aba de mês"
      );
    }
    publicas.sort((a, b) => ordemDaAba(b) - ordemDaAba(a));
    cacheTabs.set(planilha, { tabs: publicas, timestamp: now });
    return publicas;
  }

  const sheets = await getSheetsClient(cred);
  const meta = await sheets.spreadsheets.get({ spreadsheetId: planilha });

  const rawTabs = (meta.data.sheets || [])
    .map((s) => s.properties?.title)
    .filter((t): t is string => Boolean(t));

  const todas = rawTabs.length > 0 ? rawTabs : abasRecentes();
  const validTabs = soAsDeMes(todas, planilha);
  validTabs.sort((a, b) => ordemDaAba(b) - ordemDaAba(a));

  cacheTabs.set(planilha, { tabs: validTabs, timestamp: now });
  return validTabs;
}

export async function getBetsFromTab(
  tabName?: string,
  grupo: IdGrupo = GRUPO_PADRAO
): Promise<BetItem[]> {
  const tab = tabName || abaDoMesAtual();
  const planilha = planilhaObrigatoria(grupo);

  if (tab === ABA_TODOS || tab === "TODAS" || tab === "ALL") {
    return getAllBetsFromAllTabs(grupo);
  }

  const now = Date.now();
  const chave = `${planilha}:${tab}`;
  const cached = cacheBetsPerTab.get(chave);
  const ttl = tab === abaDoMesAtual() ? TTL_MES_ATUAL : TTL_MES_PASSADO;
  if (cached && now - cached.timestamp < ttl) {
    return cached.data;
  }

  let rows: string[][];

  let mapa: MapaDeColunas;

  const cred = credencialConfigurada();

  if (cred) {
    const sheets = await getSheetsClient(cred);
    // A aba inteira, e não mais um B4:L fixo: quem diz onde cada campo está é
    // o cabeçalho. Com o intervalo fixo, uma coluna inserida na planilha fazia
    // o site ler odd no lugar de valor, sem erro nenhum.
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: planilha,
      range: `${tab}!A:Z`,
    });
    const todas = (response.data.values || []) as string[][];

    const achado = localizarCabecalho(todas);
    if (!achado) {
      throw new FalhaDeLeitura({ causa: "cabecalho" }, mensagemDeCabecalho(tab));
    }
    mapa = achado.mapa;
    rows = todas.slice(achado.primeiraLinha);
  } else {
    const ordem = ordemDaAba(tab);
    const publica = await lerAbaPublica(
      planilha,
      tab,
      ordem > 0 ? { mes: ordem % 100, ano2: Math.floor(ordem / 100) % 100 } : undefined
    );
    if (!publica.ok) {
      // Mesma separação da sondagem: só "outro-mes" afirma algo sobre a aba.
      // As outras duas são sobre a leitura, e dizer "não encontrada" nelas foi
      // o que mandou procurar a aba quando o problema era o certificado.
      if (publica.motivo === "outro-mes") {
        throw new FalhaDeLeitura(
          { causa: "mes-ausente", aba: tab },
          `aba "${tab}" não encontrada na planilha pública`
        );
      }
      console.error(
        `Leitura da aba "${tab}" falhou (${publica.motivo}): ${publica.detalhe ?? "sem detalhe"}`
      );
      throw new FalhaDeLeitura(
        causaDaLeitura(publica.motivo, tab),
        `leitura da aba "${tab}" falhou (${publica.motivo}): ${publica.detalhe ?? "sem detalhe"}`
      );
    }
    // Sem recorte: as linhas vão inteiras, e o mapa do cabeçalho diz onde
    // cada campo está. Recortar B..L aqui era a outra metade da suposição
    // posicional, e desalinharia o mapa.
    const doCabecalho = mapaDeCabecalho(publica.cabecalho);
    if (!doCabecalho) {
      throw new FalhaDeLeitura({ causa: "cabecalho" }, mensagemDeCabecalho(tab));
    }
    mapa = doCabecalho;
    rows = publica.linhas;
  }

  avisarSeOLucroNaoVemDaPlanilha(tab, mapa);
  const bets = linhasParaBets(tab, rows, mapa);
  cacheBetsPerTab.set(chave, { data: bets, timestamp: now });
  return bets;
}

/**
 * Avisa quando a aba não tem coluna de LUCRO — a única cuja ausência faz o site
 * **inventar** número.
 *
 * `OBRIGATORIOS`, em `linhas.ts`, tem oito entradas, e o docblock de lá
 * sacramenta a regra: *"ausente não é falha, é campo vazio"*. A regra existe
 * por bom motivo — do contrário acrescentar coluna no código apagaria meses de
 * histórico da tela até a planilha ser atualizada. O que faltava é **saber**
 * quando ela foi exercida.
 *
 * Com `mapa.lucro` em `-1`, `cel()` devolve `""`, `lucroRaw` fica vazio, e o
 * ramo `else if (resultado === "GREEN") lucro = valor * (odd - 1)` assume. Toda
 * meia-green, todo cashout e todo lucro corrigido à mão passa a sair publicado
 * **maior do que foi** — e com ele o lucro do mês, o ROI e a curva de banca.
 * A aba continua válida, porque LUCRO não é obrigatória, então nada acusa.
 *
 * ## Por que só o lucro, e não as quatro opcionais
 *
 * Porque medi a planilha de produção, pelo CSV público, em 11/12/2026:
 *
 * | aba | LUCRO_U | MSG_ID | ADM_ID | LINK |
 * | --- | --- | --- | --- | --- |
 * | Dezembro26, Novembro26 | sim | sim | sim | **não** |
 * | Setembro26 a Abril26 | sim | sim | **não** | **não** |
 *
 * `LINK` não existe em aba nenhuma e `ADM_ID` só nas duas mais novas. Avisar
 * de toda coluna opcional ausente dispararia em **toda leitura desde o
 * primeiro dia**, e aviso que sempre dispara é aviso que ninguém lê.
 *
 * E a linha não é arbitrária: é "a ausência muda número publicado?". Sem
 * `admId` o ranking agrupa por nome em vez de por identidade — pior, não
 * errado. Sem `id` os ids derivam de `${aba}-${índice}`, que é o caso da
 * Abril26 hoje. Sem `link` não há link. Nenhuma das três **inventa** valor.
 *
 * ## Por que avisa e não recusa
 *
 * Decisão do Carlos, e ela se sustenta: recusar põe a tela de erro no lugar de
 * um histórico que, nas oito abas de hoje, está correto. `warn` e não `error`
 * porque nada falhou — a leitura deu certo, e o que mudou é a confiança no
 * número.
 *
 * Mora aqui, e não em `linhas.ts` onde o mapa é montado, porque só aqui se sabe
 * **qual aba**. Havia um segundo motivo até a #309 — `linhas.ts` entrava no
 * bundle do painel-ponte, e um `console.warn` lá viajaria para o navegador de
 * quem abrisse o painel. Esse caiu com o painel; o primeiro basta.
 */
export function avisarSeOLucroNaoVemDaPlanilha(aba: string, mapa: MapaDeColunas): void {
  if (mapa.lucro >= 0) return;
  console.warn(
    `[planilha] a aba "${aba}" não tem coluna de LUCRO. O lucro de cada aposta ` +
      "vai ser recalculado pela odd cheia, então meia-green, cashout e lucro " +
      "corrigido à mão saem publicados maiores do que foram."
  );
}

async function getAllBetsFromAllTabs(grupo: IdGrupo): Promise<BetItem[]> {
  // Sem filtro aqui: `getAvailableTabs` já só devolve mês desde a #520, e um
  // segundo filtro por nome seria a lista de exclusão a voltar pela janela.
  const tabs = await getAvailableTabs(grupo);

  const results = await Promise.all(tabs.map((t) => getBetsFromTab(t, grupo)));
  const allBets = results.flat();

  // Mesma regra da aba única: juntar meses não pode reintroduzir a aposta de
  // longo prazo no topo.
  return ordenarApostas(allBets);
}
