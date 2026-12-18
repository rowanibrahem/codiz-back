import { exec } from 'child_process';
import { createApp } from './app';
import { env } from './config/env';

const app = createApp();

function openBrowser(url: string) {
  const command =
    process.platform === 'win32'
      ? `start "" "${url}"`
      : process.platform === 'darwin'
        ? `open "${url}"`
        : `xdg-open "${url}"`;

  exec(command, (error) => {
    if (error) {
      console.warn(`Could not auto-open browser: ${error.message}`);
    }
  });
}

app.listen(env.PORT, () => {
  const baseUrl = `http://localhost:${env.PORT}`;
  const swaggerUrl = `${baseUrl}/api-docs`;

  console.log(`Codiz Dashboard API listening on ${baseUrl} (${env.NODE_ENV})`);
  console.log(`Swagger Docs: ${swaggerUrl}`);

  if (env.NODE_ENV === 'development' && process.env.AUTO_OPEN_SWAGGER !== 'false') {
    openBrowser(swaggerUrl);
  }
});
