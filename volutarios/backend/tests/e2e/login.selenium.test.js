import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals';
import { Builder, By, until } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';

jest.setTimeout(30_000);

const appUrl = process.env.E2E_BASE_URL || 'http://localhost:5173';
const email = process.env.E2E_LOGIN_EMAIL || 'admin@ifrs.edu.br';
const password = process.env.E2E_LOGIN_PASSWORD || '123456';
let driver;

describe('login ponta a ponta no navegador', () => {
  beforeAll(async () => {
    let response;
    try {
      response = await fetch(`${appUrl}/login`, { signal: AbortSignal.timeout(5_000) });
    } catch {
      throw new Error(`Front-end indisponível em ${appUrl}. Inicie o Vite antes de executar o Selenium.`);
    }
    if (!response.ok) throw new Error(`Front-end respondeu HTTP ${response.status} em ${appUrl}.`);

    const options = new chrome.Options();
    if (process.env.SELENIUM_HEADLESS !== 'false') {
      options.addArguments('--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage');
    }
    driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();
  });

  afterAll(async () => {
    if (driver) await driver.quit();
  });

  it('autentica e abre o dashboard', async () => {
    await driver.get(`${appUrl}/login`);
    const emailInput = await driver.wait(until.elementLocated(By.css('input[type="email"]')), 10_000);
    const passwordInput = await driver.wait(until.elementLocated(By.css('input[type="password"]')), 10_000);
    await emailInput.clear();
    await emailInput.sendKeys(email);
    await passwordInput.clear();
    await passwordInput.sendKeys(password);
    await driver.findElement(By.css('form button[type="submit"]')).click();

    await driver.wait(until.urlContains('/dashboard'), 15_000);
    await driver.wait(until.elementLocated(By.css('.metric-grid')), 15_000);
    expect(new URL(await driver.getCurrentUrl()).pathname).toBe('/dashboard');
  });
});
