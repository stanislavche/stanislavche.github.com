import React from 'react';
import './index.scss';
import Gameboy from './Gameboy';
import * as serviceWorker from './serviceWorker';
import * as Utils from './common/Utils';
import { loadData } from './common/loadData';
import App from './components/App';
import * as ReactDOMClient from 'react-dom/client';
import { AppContext } from './context/AppContext';
import { LanguageProvider } from './context/LanguageContext';

const isCmsRoute = window.location.pathname.startsWith('/cms') || window.location.pathname.startsWith('/admin');

if (isCmsRoute) {
	// Фавикон
	const favicon = document.getElementById('dynamic-favicon');
	if (favicon) { favicon.href = '/cms/icon.png'; favicon.type = 'image/png'; }

	document.title = 'S_TN Admin';
} else {
	Utils.setAnimatedFavicon();
}

const root = ReactDOMClient.createRoot(document.getElementById("root"));
const gameboy = ReactDOMClient.createRoot(document.getElementById("animation"));

loadData()
	.then(({ data }) => {
		if (
			isCmsRoute ||
			localStorage.getItem('stn_gameboy_shown') === '1' ||
			window.navigator.userAgent.indexOf("Edge") > -1 ||
			/iPad|iPhone|iPod|Android/i.test(navigator.userAgent)
		) {
			// Анимация пропускается — сразу включаем фоновый шум
			document.querySelector('.wrapper')?.classList.add('active');

			// CMS/Admin и iPhone: сразу рендерим App без анимации
			root.render(
				<React.StrictMode>
					<LanguageProvider>
						<AppContext.Provider value={data}>
							<App />
						</AppContext.Provider>
					</LanguageProvider>
				</React.StrictMode>
			);
		} else {
			// Остальные: Gameboy анимация
			gameboy.render(
				<React.StrictMode>
					<Gameboy root={root} data={data} />
				</React.StrictMode>
			);
		}
	})
	.catch((err) => {
		console.error("Ошибка загрузки data.json", err);
		root.render(
			<div style={{ color: '#f7e6e4', fontFamily: 'monospace', padding: '2rem', textAlign: 'center' }}>
				<p>⚠ Ошибка загрузки данных</p>
				<p style={{ fontSize: '0.8em', opacity: 0.6 }}>{String(err)}</p>
				<button
					onClick={() => window.location.reload()}
					style={{ marginTop: '1rem', padding: '0.5rem 1.5rem', cursor: 'pointer' }}
				>
					Повторить
				</button>
			</div>
		);
	});

serviceWorker.unregister();
