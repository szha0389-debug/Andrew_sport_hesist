import { Page } from '@playwright/test';
import { BasePage } from '../BasePage';

export class LogoutPage extends BasePage {
    constructor(page: Page) {
        super(page);
    }
}
