const { expect } = require('@playwright/test');

// Resolve semantic values in the actual element scope, using browser normalization.
// The separate palette contract independently pins approved token values.
async function semanticColor(locator, token) {
  return locator.evaluate((element, name) => {
    const probe = document.createElement('span');
    probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;color:var(' + name + ')';
    const raw = getComputedStyle(element).getPropertyValue(name).trim();
    if (!raw) throw new Error('Undefined semantic token: ' + name);
    // Append to body (also works when the tested element is SVG); copy resolved
    // custom property so component-scoped aliases are respected.
    probe.style.setProperty(name, raw);
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);
}
async function expectSemanticColor(locator, property, token) {
  await expect(locator).toHaveCSS(property, await semanticColor(locator, token));
}
module.exports = { semanticColor, expectSemanticColor };
