import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Toast } from './components/Toast';
import { FloatingChatbot } from './components/FloatingChatbot';
import { OfflineIndicator } from './components/OfflineIndicator';
import { DomTranslator } from './components/DomTranslator';
import { LanguageProvider } from './context/LanguageContext';

// Batch 1: Main Website (Pages 1–10)
import { HomePage } from './pages/HomePage';
import { ListingsPage } from './pages/ListingsPage';
import { SellPropertyPage } from './pages/SellPropertyPage';
import { PropertyDetailsPage } from './pages/PropertyDetailsPage';
import { AiFinderPage } from './pages/AiFinderPage';
import { ComparePropertiesPage } from './pages/ComparePropertiesPage';
import { BookVisitPage } from './pages/BookVisitPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';

// Batch 2: AI Features (Pages 11–13)
import { AiAssistantPage } from './pages/AiAssistantPage';
import { AiRenovationPage } from './pages/AiRenovationPage';
import { AiValuationPage } from './pages/AiValuationPage';

// Batch 3: Authentication & User Features (Pages 14–18)
import { LoginPage, SignupPage } from './pages/AuthPages';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { NotificationsPage } from './pages/NotificationsPage';

// Batch 4: Admin Features (Pages 19–23)
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminPropertiesPage } from './pages/AdminPropertiesPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { AdminBookingsPage } from './pages/AdminBookingsPage';
import { AdminReportsPage } from './pages/AdminReportsPage';

const PageSwitch: React.FC = () => {
  const { page, isAuthenticated, currentUser } = useApp();

  const isAdminPage =
    page === 'admin' ||
    page === 'admin-properties' ||
    page === 'admin-users' ||
    page === 'admin-bookings' ||
    page === 'admin-reports';

  if (isAdminPage && (!isAuthenticated || currentUser?.role !== 'Admin')) {
    return <LoginPage />;
  }

  const isPrivateUserPage =
    page === 'dashboard' || page === 'favorites' || page === 'notifications';

  if (isPrivateUserPage && !isAuthenticated) {
    return <LoginPage />;
  }

  switch (page) {
    case 'home':
      return <HomePage />;
    case 'buy':
      return <ListingsPage purpose="sale" />;
    case 'rent':
      return <ListingsPage purpose="rent" />;
    case 'sell':
      return <SellPropertyPage />;
    case 'property-details':
      return <PropertyDetailsPage />;
    case 'ai-finder':
      return <AiFinderPage />;
    case 'compare':
      return <ComparePropertiesPage />;
    case 'book-visit':
      return <BookVisitPage />;
    case 'about':
      return <AboutPage />;
    case 'contact':
      return <ContactPage />;
    case 'ai-assistant':
      return <AiAssistantPage />;
    case 'ai-renovation':
      return <AiRenovationPage />;
    case 'ai-valuation':
      return <AiValuationPage />;
    case 'login':
      return <LoginPage />;
    case 'signup':
      return <SignupPage />;
    case 'dashboard':
      return <UserDashboardPage />;
    case 'favorites':
      return <FavoritesPage />;
    case 'notifications':
      return <NotificationsPage />;
    case 'admin':
      return <AdminDashboardPage />;
    case 'admin-properties':
      return <AdminPropertiesPage />;
    case 'admin-users':
      return <AdminUsersPage />;
    case 'admin-bookings':
      return <AdminBookingsPage />;
    case 'admin-reports':
      return <AdminReportsPage />;
    default:
      return <HomePage />;
  }
};

const AppShell: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#FBF8F1] text-[#1C1F1D]">
      <Navbar />
      <main className="flex-1">
        <PageSwitch />
      </main>
      <Footer />
      <FloatingChatbot />
      <OfflineIndicator />
      <Toast />
      <DomTranslator />
    </div>
  );
};

export default function App() {
  return (
    <LanguageProvider>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </LanguageProvider>
  );
}
