import { Toaster } from "@/components/ui/toaster"
import { ThemeProvider } from "next-themes"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import { lazy, Suspense } from 'react';
import Home from './pages/Home';
const ALeila = lazy(() => import('./pages/ALeila'));
const Programas = lazy(() => import('./pages/Programas'));
const Duvidas = lazy(() => import('./pages/Duvidas'));
const Agenda = lazy(() => import('./pages/Agenda'));
const GuiaPrimeiraHabilitacao = lazy(() => import('./pages/GuiaPrimeiraHabilitacao'));
const CentroDeConhecimento = lazy(() => import('./pages/CentroDeConhecimento'));
const CnhHome = lazy(() => import('./cnh/pages/CnhHome'));
const ComoFunciona = lazy(() => import('./cnh/pages/ComoFunciona'));
const ComoTirarPrimeiraCNH = lazy(() => import('./cnh/pages/ComoTirarPrimeiraCNH'));
const CentralAjuda = lazy(() => import('./cnh/pages/CentralAjuda'));
const ConteudoDetalhe = lazy(() => import('./cnh/pages/ConteudoDetalhe'));
const Problemas = lazy(() => import('./cnh/pages/Problemas'));
const ProblemaDetalhe = lazy(() => import('./cnh/pages/ProblemaDetalhe'));
const Documentos = lazy(() => import('./cnh/pages/Documentos'));
const Custos = lazy(() => import('./cnh/pages/Custos'));
const LinksOficiais = lazy(() => import('./cnh/pages/LinksOficiais'));
const CnhLogin = lazy(() => import('./cnh/pages/CnhLogin'));
const Onboarding = lazy(() => import('./cnh/pages/Onboarding'));
const Dashboard = lazy(() => import('./cnh/pages/Dashboard'));
const Jornada = lazy(() => import('./cnh/pages/Jornada'));
const EtapaDetalhe = lazy(() => import('./cnh/pages/EtapaDetalhe'));
const Perfil = lazy(() => import('./cnh/pages/Perfil'));
const Atlas = lazy(() => import('./pages/Atlas'));
const Privacidade = lazy(() => import('./pages/Privacidade'));
const Termos = lazy(() => import('./pages/Termos'));
import BrandLoader from './components/leila/BrandLoader';
import FloatingWhatsApp from './components/leila/FloatingWhatsApp';
import GlobalPullToRefresh from './components/leila/GlobalPullToRefresh';
import AdminRoute from './components/AdminRoute';
import ProtectedRoute from '@/components/ProtectedRoute';
import CnhLayout from './cnh/components/CnhLayout';
import { SiteConfigProvider } from './lib/SiteConfigContext';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import OAuthConsent from './pages/OAuthConsent';
// Add page imports here

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return <BrandLoader />;
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Suspense fallback={<BrandLoader />}>
    <Routes>
      {/* Auth + OAuth consent — always accessible, no auth guard */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/oauth/consent" element={<OAuthConsent />} />
      <Route path="/privacidade" element={<Privacidade />} />
      <Route path="/termos" element={<Termos />} />
      {/* Links antigos de autoagendamento agora direcionam o aluno ao contato com a Leila. */}
      <Route path="/agendar-aula/:token" element={<Navigate to="/agenda" replace />} />
      {/* Main app — existing site (UNCHANGED) */}
      <Route path="/" element={<Home />} />

      {/* Minha Primeira CNH — isolated platform */}
      <Route path="/minha-primeira-cnh" element={<CnhHome />} />
      <Route path="/minha-primeira-cnh/como-funciona" element={<ComoFunciona />} />
      <Route path="/minha-primeira-cnh/como-tirar-primeira-cnh" element={<ComoTirarPrimeiraCNH />} />
      <Route path="/minha-primeira-cnh/duvidas" element={<CentralAjuda />} />
      <Route path="/minha-primeira-cnh/duvidas/:slug" element={<ConteudoDetalhe />} />
      <Route path="/minha-primeira-cnh/problemas" element={<Problemas />} />
      <Route path="/minha-primeira-cnh/problemas/:slug" element={<ProblemaDetalhe />} />
      <Route path="/minha-primeira-cnh/documentos" element={<Documentos />} />
      <Route path="/minha-primeira-cnh/custos" element={<Custos />} />
      <Route path="/minha-primeira-cnh/links" element={<LinksOficiais />} />
      <Route path="/minha-primeira-cnh/login" element={<CnhLogin />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/minha-primeira-cnh/login" replace />} />}>
        <Route path="/minha-primeira-cnh/onboarding" element={<Onboarding />} />
        <Route element={<CnhLayout />}>
          <Route path="/minha-primeira-cnh/dashboard" element={<Dashboard />} />
          <Route path="/minha-primeira-cnh/jornada" element={<Jornada />} />
          <Route path="/minha-primeira-cnh/jornada/etapa/:id" element={<EtapaDetalhe />} />
          <Route path="/minha-primeira-cnh/ajuda" element={<CentralAjuda />} />
          <Route path="/minha-primeira-cnh/perfil" element={<Perfil />} />
        </Route>
      </Route>

      {/* Leila site */}
      <Route path="/a-leila" element={<ALeila />} />
      <Route path="/programas" element={<Programas />} />
      <Route path="/duvidas" element={<Duvidas />} />
      <Route path="/agenda" element={<Agenda />} />
      <Route path="/guia-primeira-habilitacao" element={<GuiaPrimeiraHabilitacao />} />
      <Route path="/centro-de-conhecimento" element={<CentroDeConhecimento />} />
      <Route element={<AdminRoute />}>
        <Route path="/atlas" element={<Atlas />} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
    </Suspense>
  );
};


function App() {

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      value={{ light: "light-mode", dark: "dark-mode" }}
    >
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <SiteConfigProvider>
        <Router>
          <ScrollToTop />
          <GlobalPullToRefresh>
            <AuthenticatedApp />
          </GlobalPullToRefresh>
          <FloatingWhatsApp />
        </Router>
        </SiteConfigProvider>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
    </ThemeProvider>
  )
}

export default App