import { Layout as AntLayout, ConfigProvider } from 'antd';
import { Outlet } from "react-router-dom";
import Sidebar from './Sidebar';
import Header from './Header';
import { useEffect, useState } from 'react';
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { getThemeConfig } from '../theme/config';

const { Content } = AntLayout;

const Layout = () => {
  const [darkMode, setDarkMode] = useState<boolean>(
    () => localStorage.getItem('darkMode') === 'true'
  );
  const toggleDarkMode = () => {
    setDarkMode((prev) => !prev);
  };
  const [client] = useState(new QueryClient());
  const isFixed = localStorage.getItem('isHeaderFixed') === 'true';

  useEffect(() => {
    localStorage.setItem('darkMode', String(darkMode));
    document.documentElement.classList.toggle('dark', darkMode);
    document.body.classList.toggle('dark', darkMode);
  }, [darkMode]);

  return (
    <ConfigProvider theme={getThemeConfig(darkMode)}>
      <QueryClientProvider client={client}>
        <div className={darkMode ? 'dark' : ''}>
          <AntLayout className="min-h-screen bg-gray-100 dark:bg-gray-900">
            <Sidebar />
            <AntLayout className="bg-gray-100 dark:bg-gray-900">
              <Header darkMode={darkMode} toggleDarkMode={toggleDarkMode} isFixed={isFixed} />
              <Content
                className={`p-4 sm:ml-64 min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100 ${isFixed ? 'mt-16' : ''}`}
              >
                <Outlet />
              </Content>
            </AntLayout>
          </AntLayout>
        </div>
      </QueryClientProvider>
    </ConfigProvider>
  );
};

export default Layout;