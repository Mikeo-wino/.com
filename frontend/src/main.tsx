import React from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import './index.css';
import Editor from './pages/Editor';
import PublicView from './pages/PublicView';

const router = createBrowserRouter([
	{ path: '/', element: <Editor /> },
	{ path: '/p/:slug', element: <PublicView /> },
]);

const root = createRoot(document.getElementById('root')!);
root.render(
	<React.StrictMode>
		<RouterProvider router={router} />
	</React.StrictMode>
);