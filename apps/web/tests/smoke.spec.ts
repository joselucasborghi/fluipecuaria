import { expect, test } from '@playwright/test';

const demoUser = {
  email: 'demo@fluipecuaria.app',
  password: 'admin123'
};

test('fluxo principal: login, propriedade, lote e pesagem', async ({ page }) => {
  const propertyName = `Propriedade Teste ${Date.now()}`;
  const lotName = `Lote Teste ${Date.now()}`;

  await page.goto('/login');
  await page.fill('input#email', demoUser.email);
  await page.fill('input#password', demoUser.password);
  await page.getByRole('button', { name: 'Entrar' }).click();

  await page.waitForURL('**/dashboard');
  await expect(page.getByText('Resumo geral')).toBeVisible();

  await page.getByRole('link', { name: 'Propriedades' }).click();
  await page.waitForURL('**/properties');

  await page.getByRole('button', { name: 'Nova propriedade' }).click();
  await page.fill('input#name', propertyName);
  await page.fill('input#city', 'Cidade Teste');
  await page.fill('input#state', 'MG');
  await page.fill('input#areaHa', '50');
  await page.getByRole('button', { name: 'Criar propriedade' }).click();

  const propertyCard = page.locator('div').filter({ has: page.getByRole('heading', { name: propertyName }) }).first();
  await expect(propertyCard.getByRole('heading', { name: propertyName })).toBeVisible();

  await propertyCard.getByRole('link', { name: 'Visualizar lotes' }).click();
  await page.waitForURL('**/properties/**/lots');

  await page.getByRole('button', { name: 'Novo lote' }).click();
  await page.fill('input#name', lotName);
  await page.getByRole('combobox').click();
  await page.getByRole('option', { name: 'BEZERRO' }).click();
  await page.fill('input#headcount', '15');
  await page.fill('input#avgWeightKg', '120');
  await page.getByRole('button', { name: 'Criar lote' }).click();

  const lotCard = page.getByRole('heading', { name: lotName });
  await expect(lotCard).toBeVisible();
  await lotCard.locator('..').getByRole('link', { name: 'Detalhes do lote' }).click();

  await page.waitForURL('**/lots/**');
  await page.getByRole('button', { name: '+ Pesagem' }).click();
  await page.fill('input#avgWeightKg', '125');
  await page.fill('input#headcount', '15');
  await page.getByRole('button', { name: 'Salvar' }).click();

  await expect(page.getByRole('tab', { name: 'Pesagens' })).toBeVisible();

  await page.getByRole('link', { name: 'Dashboard' }).click();
  await page.waitForURL('**/dashboard');
  await expect(page.getByText('Resumo geral')).toBeVisible();
});
