import { Link } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import Header from "@/components/leila/Header";
import Footer from "@/components/leila/Footer";
import MarketingPageTransition from "@/components/leila/MarketingPageTransition";
import Seo from "@/components/leila/Seo";
import { useSiteConfig } from "@/lib/SiteConfigContext";

export default function Privacidade() {
  const { site, whatsappLink } = useSiteConfig();

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Política de Privacidade | Dirija com Leila"
        description="Saiba como os dados pessoais são tratados no site Dirija com Leila e na plataforma Minha Primeira CNH."
        path="/privacidade"
      />
      <Header />
      <MarketingPageTransition>
        <main className="mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
          <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted-foreground">
            <Link to="/" className="hover:text-primary hover:underline">Início</Link>
            <span aria-hidden="true"> / </span>
            <span>Política de Privacidade</span>
          </nav>
          <h1 className="font-heading text-3xl font-bold text-foreground sm:text-4xl">Política de Privacidade</h1>
          <p className="mt-3 text-sm text-muted-foreground">Última atualização: 17 de outubro de 2026</p>
          <p className="mt-6 text-base leading-relaxed text-muted-foreground">
            Esta política explica como o site Dirija com Leila e a área Minha Primeira CNH tratam dados pessoais
            quando você navega, cria uma conta ou registra informações da sua jornada de habilitação.
          </p>

          <div className="mt-8 space-y-8 text-base leading-relaxed text-foreground">
            <section>
              <h2 className="font-heading text-xl font-semibold">1. Quem é responsável pelos dados</h2>
              <p className="mt-2 text-muted-foreground">
                A responsável indicada para este site é Leila Fraleoni, que pode ser contatada pelo canal de atendimento
                abaixo. Antes de enviar documentos ou informações adicionais, fale conosco para confirmar se são necessários;
                a plataforma não solicita o envio de senhas nem de dados bancários pelo WhatsApp.
              </p>
              <a href={whatsappLink("Olá! Gostaria de falar sobre privacidade e meus dados pessoais.")} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary/25 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/5 focus-ring">
                <MessageCircle className="h-4 w-4" /> Contato sobre privacidade
              </a>
              <p className="mt-2 text-sm text-muted-foreground">Atendimento: {site.phoneDisplay}.</p>
            </section>

            <section>
              <h2 className="font-heading text-xl font-semibold">2. Quais dados podem ser tratados</h2>
              <ul className="mt-2 list-disc space-y-2 pl-6 text-muted-foreground">
                <li>Dados de conta e perfil, como nome, e-mail, foto, telefone, cidade e estado, conforme você os informar.</li>
                <li>Dados da jornada CNH, como categoria escolhida, etapas e progresso, datas e modalidades do processo e observações inseridas por você.</li>
                <li>Feedback enviado sobre artigos e orientações, incluindo o tipo de avaliação e comentários que decidir escrever.</li>
                <li>Dados técnicos necessários para autenticação, funcionamento, prevenção de abuso e segurança, tratados pela infraestrutura da plataforma.</li>
              </ul>
              <p className="mt-2 text-muted-foreground">
                Não insira no campo de observações dados sensíveis ou documentos pessoais que não sejam necessários à finalidade da jornada.
              </p>
            </section>

            <section>
              <h2 className="font-heading text-xl font-semibold">3. Para que usamos os dados</h2>
              <p className="mt-2 text-muted-foreground">
                Usamos os dados para autenticar sua conta, apresentar e recuperar sua jornada, registrar seu progresso,
                responder a solicitações, manter a segurança e corrigir falhas. As bases legais aplicáveis podem incluir
                execução de contrato ou procedimentos preliminares, legítimo interesse relacionado à segurança e consentimento
                quando exigido pela legislação.
              </p>
            </section>

            <section>
              <h2 className="font-heading text-xl font-semibold">4. Serviços e compartilhamento</h2>
              <p className="mt-2 text-muted-foreground">
                Os dados necessários ao funcionamento são processados pela plataforma Base44, que fornece infraestrutura
                de aplicação e armazenamento. Se você escolher entrar com Google, o processo de autenticação também envolve
                os serviços do Google. Ao abrir links externos, como WhatsApp ou sites de órgãos públicos, você passa a estar
                sujeito às políticas desses serviços. Não comercializamos dados pessoais.
              </p>
            </section>

            <section>
              <h2 className="font-heading text-xl font-semibold">5. Armazenamento e segurança</h2>
              <p className="mt-2 text-muted-foreground">
                Aplicamos controles técnicos e organizacionais destinados a proteger os dados contra acesso, alteração ou
                divulgação não autorizados. Nenhum serviço conectado à internet pode garantir segurança absoluta. Mantemos
                os dados enquanto necessários à conta e às finalidades descritas, respeitando obrigações legais e registros
                técnicos que possam ter prazos próprios na infraestrutura dos fornecedores.
              </p>
            </section>

            <section>
              <h2 className="font-heading text-xl font-semibold">6. Seus direitos e exclusão da conta</h2>
              <p className="mt-2 text-muted-foreground">
                Nos termos da LGPD, você pode solicitar confirmação do tratamento, acesso, correção, informações sobre uso e
                compartilhamento, oposição quando cabível e eliminação de dados tratados com base em consentimento, observadas
                as exceções legais. A área do aluno oferece um fluxo de exclusão de conta; a exclusão pode não abranger registros
                que precisem ser conservados por obrigação legal ou segurança.
              </p>
              <p className="mt-2 text-muted-foreground">
                Para exercer direitos ou tirar dúvidas, use o canal de contato indicado nesta página.
              </p>
            </section>

            <section>
              <h2 className="font-heading text-xl font-semibold">7. Links e alterações</h2>
              <p className="mt-2 text-muted-foreground">
                O site contém links para fontes oficiais e serviços de terceiros. Não controlamos as práticas de privacidade
                desses sites. Podemos atualizar esta política quando o serviço ou a legislação mudar; a data no início da página
                indica a revisão mais recente.
              </p>
            </section>
          </div>
          <p className="mt-10 text-sm text-muted-foreground">
            Leia também os <Link to="/termos" className="font-semibold text-primary hover:underline">Termos de Uso</Link>.
          </p>
        </main>
      </MarketingPageTransition>
      <Footer />
    </div>
  );
}
