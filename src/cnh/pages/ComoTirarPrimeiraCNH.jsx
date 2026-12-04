import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, ChevronRight, MapPin } from "lucide-react";
import CnhSeo from "@/cnh/components/conteudo/CnhSeo";
import CnhPublicHeader from "@/cnh/components/conteudo/CnhPublicHeader";
import Breadcrumb from "@/cnh/components/conteudo/Breadcrumb";
import AvisoConfiabilidade from "@/cnh/components/conteudo/AvisoConfiabilidade";
import CTAJornada from "@/cnh/components/conteudo/CTAJornada";
import { base44 } from "@/api/base44Client";

/**
 * Dados estáticos das 24 etapas para exibição pública.
 * Títulos e tipos acompanham os registros EtapaCNH (ativo=true).
 * Os resumos públicos podem ser mais explicativos; a página usa dados estáticos
 * para acesso anônimo sem alterar as regras de acesso (RLS).
 * Última revisão do conteúdo público: 2026-10-16.
 */
const ETAPAS = [
  { codigo: "01", titulo: "Comece sua primeira habilitação", tipo: "INFORMATIVA", resumo: "Confira os requisitos básicos: idade mínima, documentos e restrições legais antes de começar." },
  { codigo: "02", titulo: "Entre ou crie sua conta gov.br", tipo: "APLICATIVO", resumo: "Crie ou acesse sua conta gov.br para entrar no aplicativo CNH do Brasil e utilizar os serviços oficiais. Siga o nível de validação solicitado pelo próprio serviço." },
  { codigo: "03", titulo: "Baixe o aplicativo CNH do Brasil", tipo: "APLICATIVO", resumo: "Instale o app oficial do governo para gerenciar curso teórico, LADV e CNH digital." },
  { codigo: "04", titulo: "Faça o requerimento da primeira habilitação", tipo: "SERVICO_OFICIAL", resumo: "Inicie o requerimento nos canais oficiais indicados pelo Detran-SP e confira quais documentos e dados serão solicitados." },
  { codigo: "05", titulo: "Faça o curso teórico", tipo: "CURSO", resumo: "Conclua o curso sobre legislação de trânsito, direção defensiva e primeiros socorros. Gratuito pelo app." },
  { codigo: "06", titulo: "Abra o processo no Detran-SP e faça a biometria", tipo: "SERVICO_OFICIAL", resumo: "Abra oficialmente seu processo, gerando o RENACH e fazendo a coleta biométrica." },
  { codigo: "07", titulo: "Faça a avaliação psicológica", tipo: "EXAME", resumo: "Exame com psicólogo credenciado pelo Detran-SP. Confira o valor vigente indicado abaixo e confirme no serviço oficial antes do pagamento." },
  { codigo: "08", titulo: "Faça o exame médico", tipo: "EXAME", resumo: "Avaliação de aptidão física e mental com médico credenciado. Confira o valor vigente indicado abaixo e confirme no serviço oficial antes do pagamento." },
  { codigo: "09", titulo: "Confira o registro do curso teórico", tipo: "SERVICO_OFICIAL", resumo: "Certificados emitidos no app CNH do Brasil a partir de 10/09/2026 são atualizados automaticamente no Detran-SP. Se o registro não aparecer e isso impedir o agendamento da prova, solicite a validação manual pelo serviço oficial. Para certificados anteriores, confira a orientação vigente do Detran-SP." },
  { codigo: "10", titulo: "Pague a taxa do exame teórico", tipo: "PAGAMENTO", resumo: "Pague a taxa oficial da prova teórica pelo canal de pagamento indicado pelo Detran-SP. Confira o valor vigente abaixo antes de pagar." },
  { codigo: "11", titulo: "Agende o exame teórico", tipo: "AGENDAMENTO", resumo: "Agende data, horário e local da prova teórica no Portal do Detran-SP." },
  { codigo: "12", titulo: "Faça o exame teórico", tipo: "PROVA", resumo: "Prova com 30 questões, mínimo de 20 acertos em 60 minutos. Se reprovar, a taxa paga pode dar direito a uma segunda tentativa sem nova cobrança, no mesmo dia e unidade, conforme disponibilidade e regras do serviço oficial." },
  { codigo: "13", titulo: "Emita sua LADV", tipo: "SERVICO_OFICIAL", resumo: "Emita a Licença de Aprendizagem de Direção Veicular no app CNH do Brasil. Gratuita." },
  { codigo: "14", titulo: "Escolha como fará suas aulas práticas", tipo: "INFORMATIVA", resumo: "Decida entre instrutor autônomo credenciado ou autoescola para as aulas práticas." },
  { codigo: "15", titulo: "Faça suas aulas práticas", tipo: "AULA", resumo: "Realize o mínimo exigido de aulas práticas. Para a habilitação A/B, são 2 horas por categoria: 2 horas para moto e 2 horas para carro." },
  { codigo: "16", titulo: "Conclua e registre seu curso prático", tipo: "CONCLUSAO", resumo: "Finalize as aulas e gere o certificado de conclusão do curso prático." },
  { codigo: "17", titulo: "Valide o curso prático, quando necessário", tipo: "SERVICO_OFICIAL", resumo: "O registro do curso prático normalmente é atualizado automaticamente. Solicite validação manual somente se o registro não estiver atualizado e isso impedir o agendamento. Confira a orientação vigente no serviço oficial do Detran-SP." },
  { codigo: "18", titulo: "Faça o exame toxicológico, quando aplicável", tipo: "EXAME", resumo: "Em São Paulo, é exigido para processos de primeira habilitação iniciados a partir de 17/06/2026. Faça-o após concluir o último curso prático exigido para sua categoria, em laboratório credenciado pela Senatran. O resultado deve ser negativo e estar válido no momento da emissão da PPD." },
  { codigo: "19", titulo: "Pague a taxa do exame prático", tipo: "PAGAMENTO", resumo: "Pague a taxa oficial do exame prático pelo canal indicado pelo Detran-SP. Se também quiser a CNH física, a taxa de emissão deve ser paga antes da realização da prova prática. Confirme os valores vigentes no serviço oficial." },
  { codigo: "20", titulo: "Agende o exame prático", tipo: "AGENDAMENTO", resumo: "Agende data, horário e local do exame prático de direção veicular." },
  { codigo: "21", titulo: "Faça o exame prático", tipo: "PROVA", resumo: "Compareça com documento oficial com foto e LADV, com antecedência mínima de 15 minutos. O veículo deve estar licenciado, regular, em boas condições e identificado conforme as regras do Detran-SP. Em caso de reprovação, consulte imediatamente a comissão examinadora sobre o reteste no mesmo dia e local, quando aplicável." },
  { codigo: "22", titulo: "Finalize a emissão da sua PPD (Permissão para Dirigir)", tipo: "CONCLUSAO", resumo: "Após a aprovação no exame prático, a PPD será emitida quando todos os requisitos estiverem concluídos. Para processos iniciados a partir de 17/06/2026, também é necessário confirmar resultado toxicológico negativo e válido." },
  { codigo: "23", titulo: "Acesse sua CNH digital", tipo: "CONCLUSAO", resumo: "CNH Digital gratuita no app CNH do Brasil, com o mesmo valor legal da física." },
  { codigo: "24", titulo: "Receba ou solicite sua CNH física (opcional)", tipo: "CONCLUSAO", resumo: "A CNH digital é gratuita. Se desejar a versão física, pague a taxa de emissão com postagem antes da prova prática, conforme orientação do Detran-SP. Esta etapa serve para acompanhar a emissão e o envio; confirme o valor vigente no serviço oficial." },
];

const TIPO_LABELS = {
  INFORMATIVA: "Informação",
  DOCUMENTO: "Documento",
  APLICATIVO: "Aplicativo",
  SERVICO_OFICIAL: "Serviço Oficial",
  EXAME: "Exame",
  CURSO: "Curso",
  PROVA: "Prova",
  AULA: "Aula",
  PAGAMENTO: "Pagamento",
  AGENDAMENTO: "Agendamento",
  CONCLUSAO: "Conclusão",
};

export default function ComoTirarPrimeiraCNH() {
  const [authed, setAuthed] = useState(false);
  const [custos, setCustos] = useState([]);
  const [custosErro, setCustosErro] = useState(false);

  useEffect(() => {
    base44.auth.isAuthenticated().then(setAuthed).catch(() => {});
  }, []);

  useEffect(() => {
    let mounted = true;
    base44.entities.CustoCNH.filter({ vigente: true }, "servico", 100)
      .then((lista) => { if (mounted) { setCustos(lista); setCustosErro(false); } })
      .catch(() => { if (mounted) { setCustos([]); setCustosErro(true); } });
    return () => { mounted = false; };
  }, []);

  const obterCustoEtapa = (codigo) => {
    const registros = custos.filter(
      (c) => c.etapa_codigo === codigo && c.tipo === "TAXA_OFICIAL" && Number.isFinite(Number(c.valor))
    );
    if (registros.length === 0) return null;
    const total = registros.reduce((soma, c) => soma + Number(c.valor), 0);
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(total);
  };

  const ctaTo = authed ? "/minha-primeira-cnh/dashboard" : "/minha-primeira-cnh/login";

  return (
    <div className="min-h-screen bg-surface">
      <CnhSeo
        title="Como tirar a primeira CNH em São Paulo: passo a passo | Minha Primeira CNH"
        description="Guia completo com as 24 etapas para tirar sua primeira habilitação em São Paulo. Veja o que fazer em cada etapa, documentos necessários e custos."
        path="/minha-primeira-cnh/como-tirar-primeira-cnh"
      />
      <CnhPublicHeader />

      <main className="mx-auto max-w-3xl px-4 py-8 lg:px-6 lg:py-12">
        <Breadcrumb
          items={[
            { label: "Minha Primeira CNH", to: "/minha-primeira-cnh" },
            { label: "Como tirar a primeira CNH" },
          ]}
        />

        <h1 className="mt-4 font-heading text-3xl font-bold leading-tight text-foreground sm:text-4xl">
          Como tirar a primeira CNH em São Paulo: passo a passo
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          O processo para tirar sua primeira habilitação em São Paulo tem 24 etapas,
          desde a verificação dos requisitos até a emissão da CNH. Veja abaixo o
          resumo de cada etapa.
        </p>

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-border bg-card p-4">
          <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" strokeWidth={1.8} />
          <p className="text-sm leading-relaxed text-muted-foreground">
            Esta plataforma é um guia orientativo. Ela não emite CNH nem substitui
            os serviços oficiais do Detran-SP, gov.br ou Senatran. Os procedimentos
            oficiais são realizados nos canais dos órgãos responsáveis.
          </p>
        </div>

        {/* Lista de etapas */}
        <div className="mt-8 space-y-3">
          {ETAPAS.map((etapa) => (
            <div
              key={etapa.codigo}
              className="rounded-xl border border-border bg-card p-4 transition-shadow hover:shadow-card lg:p-5"
            >
              <div className="flex items-start gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-heading text-sm font-bold text-primary">
                  {etapa.codigo}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-base font-bold leading-snug text-foreground">
                      {etapa.titulo}
                    </h2>
                    <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                      {TIPO_LABELS[etapa.tipo] || etapa.tipo}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {etapa.resumo}
                  </p>
                  {["07", "08", "10", "19"].includes(etapa.codigo) && (
                    <p className="mt-2 text-sm font-medium text-foreground">
                      {custosErro
                        ? "Não foi possível carregar os valores cadastrados. Consulte o serviço oficial do Detran-SP antes de pagar."
                        : obterCustoEtapa(etapa.codigo)
                          ? `Valor cadastrado: ${obterCustoEtapa(etapa.codigo)}. Confirme no serviço oficial antes de pagar.`
                          : "Consulte o valor vigente no serviço oficial do Detran-SP antes de pagar."}
                    </p>
                  )}
                  {etapa.codigo === "19" && (
                    <p className="mt-2 text-sm font-medium text-foreground">
                      {custosErro
                        ? "CNH física opcional: não foi possível carregar os valores cadastrados. Consulte a taxa vigente no serviço oficial antes de pagar."
                        : obterCustoEtapa("24")
                          ? `CNH física opcional: ${obterCustoEtapa("24")}. O pagamento deve ser feito antes da prova prática; confirme no serviço oficial.`
                          : "CNH física opcional: consulte a taxa de emissão com postagem no serviço oficial e pague antes da prova prática."}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-10 rounded-xl border border-primary/20 bg-primary/5 p-6 text-center lg:p-8">
          <h2 className="font-heading text-lg font-bold text-foreground">
            Quer acompanhar cada etapa do seu processo?
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Crie sua jornada gratuita e acompanhe seu progresso etapa por etapa.
          </p>
          <Link
            to={ctaTo}
            className="mt-4 inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-primary px-8 font-heading font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-ring"
          >
            Começar minha jornada
            <ChevronRight className="h-5 w-5" />
          </Link>
        </div>

        <div className="mt-8">
          <AvisoConfiabilidade />
        </div>
      </main>
    </div>
  );
}