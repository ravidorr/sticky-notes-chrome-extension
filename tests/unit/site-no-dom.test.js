/**
 * @jest-environment node
 *
 * Site scripts loaded where window and document do not exist. jsdom cannot
 * remove those globals, so these guards run in the node environment.
 */

import { jest, describe, it, expect } from '@jest/globals';

describe('site scripts without a DOM', () => {
    it('theme helpers fall back to light', async () => {
        const { getPreferredTheme, applyTheme, getCurrentTheme } = await import('../../site/js/scripts.js?nodom');

        expect(getPreferredTheme()).toBe('light');
        expect(() => applyTheme('dark')).not.toThrow();
        expect(getCurrentTheme()).toBe('light');
    });

    it('dashboard.js skips auto-init when document is undefined', async () => {
        await expect(import('../../site/js/dashboard.js?nodom')).resolves.toBeDefined();
    });

    it('generate-key.js does not auto-initialize when window is undefined', async () => {
        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

        await import('../../site/js/generate-key.js?nodom');
        await new Promise((resolve) => setTimeout(resolve, 20));

        expect(errorSpy).not.toHaveBeenCalled();
        errorSpy.mockRestore();
    });
});
