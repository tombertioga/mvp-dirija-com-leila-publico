import { Link } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import Header from "@/components/leila/Header";
import Footer from "@/components/leila/Footer";
import MarketingPageTransition from "@/components/leila/MarketingPageTransition";
import Seo from "@/components/leila/Seo";
import { useSiteConfig } from "@/lib/SiteConfigContext";

export default function Termos() {
  const { whatsappLink, site } = useSiteConfig();

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Termos de Uso | Dirija com Leila"
        description="Consulte as condições de uso do site Dirija com Leila e da plataforma Minha Primeira CNH."
        path="/termos"
      />
      <Header />
      <MarketingPageTransition>
        <main className="mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
          <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted-foreground">
            <Link to="/" className="hover:text-primary hover:underline">Início</Link>
            <span aria-hidden="true"> / </span>
            <span>Termos de Uso</span>
          </nav>
          <h1 className="font-heading text-3xl font-bold text-foreground sm:text-4xl">Termos de Uso</h1>
          <p className="mt-3 text-sm text-muted-foreground">Última atualização: 17 de outubro de 2026</p>
          <p className="mt-6 text-base leading-relaxed text-muted-foreground">
            Ao utilizar este site ou a área Minha Primeira CNH, você concorda com estes termos. Se não concordar,
            interrompa o uso e entre em contato para esclarecer suas dúvidas.
          </p>

          <div className="mt-8 space-y-8 text-base leading-relaxed text-foreground">
            <section>
              <h2 className="font-heading text-xl font-semibold">1. Finalidade do serviço</h2>
              <p className="mt-2 text-muted-foreground">
                O site apresenta informações sobre aulas e serviços de direção. A plataforma Minha Primeira CNH organiza
                orientações e permite acompanhar etapas e progresso pessoal. O conteúdo tem finalidade informativa e não
                substitui as instruções, decisões ou registros oficiais do Detran-SP, Senatran ou outros órgãos competentes.
              </p>
            </section>

            <section>
              <h2 className="font-heading text-xl font-semibold">2. Informações oficiais e mudanças de regras</h2>
              <p className="mt-2 text-muted-foreground">
                Procedimentos, documentos, prazos e valores podem mudar. Sempre confirme os requisitos e valores atuais nos
                canais oficiais indicados na plataforma antes de pagar taxas ou tomar decisões. A disponibilização de uma
                orientação não garante aprovação em exames, emissão de habilitação ou prazo de atendimento de órgãos públicos.
              </p>
            </section>

            <section>
              <h2 className="font-heading text-xl font-semibold">3. Conta e responsabilidades do usuário</h2>
              <ul className="mt-2 list-disc space-y-2 pl-6 text-muted-foreground">
                <li>Forneça informações corretas e mantenha seus dados de acesso em segurança.</li>
                <li>Não compartilhe suas credenciais nem tente acessar dados ou contas de outras pessoas.</li>
                <li>Não utilize o serviço para atividades ilegais, abusivas, automatizadas ou que prejudiquem a plataforma.</li>
                <li>Revise as informações da sua jornada; os dados registrados são um apoio de organização pessoal.</li>
              </ul>
            </section>

            <section>
              <h2 className="font-heading text-xl font-semibold">4. Propriedade intelectual e links externos</h2>
              <p className="mt-2 text-muted-foreground">
                Textos, identidade visual e materiais próprios são protegidos pela legislação aplicável. É permitido compartilhar
                links públicos para fins pessoais e informativos, sem remover atribuições ou apresentar o conteúdo como oficial.
                Links para órgãos públicos e terceiros levam a ambientes que possuem regras próprias.
              </p>
            </section>

            <section>
              <h2 className="font-heading text-xl font-semibold">5. Disponibilidade e limites</h2>
              <p className="mt-2 text-muted-foreground">
                Buscamos manter o serviço disponível e atualizado, mas podem ocorrer interrupções, manutenção ou erros.
                A plataforma não substitui orientação individual de órgão público ou profissional habilitado, nem assume
                responsabilidade por decisões tomadas exclusivamente com base em informação que tenha sido alterada por terceiros
                ou ainda não atualizada.
              </p>
            </section>

            <section>
              <h2 className="font-heading text-xl font-semibold">6. Encerramento da conta</h2>
              <p className="mt-2 text-muted-foreground">
                Você pode deixar de usar o serviço a qualquer momento e solicitar a exclusão da conta pelo fluxo disponibilizado
                na área do aluno. O tratamento e a eliminação dos dados seguem a <Link to="/privacidade" className="font-semibold text-primary hover:underline">Política de Privacidade</Link>
                e as obrigações legais aplicáveis.
              </p>
            </section>

            <section>
              <h2 className="font-heading text-xl font-semibold">7. Alterações e contato</h2>
              <p className="mt-2 text-muted-foreground">
                Estes termos podem ser atualizados para refletir mudanças no serviço ou na legislação. Para dúvidas sobre o
                serviço ou estes termos, fale com Leila Fraleoni pelo canal de atendimento.
              </p>
              <a href={whatsappLink("Olá! Tenho uma dúvida sobre os Termos de Uso do site.")} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary/25 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/5 focus-ring">
                <MessageCircle className="h-4 w-4" /> Falar com a responsável
              </a>
              <p className="mt-2 text-sm text-muted-foreground">Atendimento: {site.phoneDisplay}.</p>
            </section>
          </div>
          <p className="mt-10 text-sm text-muted-foreground">
            Consulte também a <Link to="/privacidade" className="font-semibold text-primary hover:underline">Política de Privacidade</Link>.
          </p>
        </main>
      </MarketingPageTransition>
      <Footer />
    </div>
  );
}
