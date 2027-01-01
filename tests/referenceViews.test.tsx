import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CardRuleControlPanel } from '../src/components/views/CardRuleControlPanel'
import { JunctionProgressionPanel } from '../src/components/views/JunctionProgressionPanel'
import { CallShopChecklist } from '../src/components/views/CallShopChecklist'

describe('T3-08 reference panel SSR hygiene and accessibility', () => {
  it('renders CardRuleControlPanel cleanly with zero inline styles, zero /256 fractions, and valid aria-pressed', () => {
    const html = renderToStaticMarkup(<CardRuleControlPanel initialRegion="Dollet" />)
    expect(html).not.toMatch(/\bstyle\s*=/i)
    expect(html).not.toContain('/256')
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('Dollet Region')
    expect(html).toContain('Left Diamond')
    expect(html).toContain('PuPu')
  })

  it('renders JunctionProgressionPanel cleanly across all 4 discs with zero inline styles and valid aria-pressed', () => {
    for (const disc of [1, 2, 3, 4] as const) {
      const html = renderToStaticMarkup(<JunctionProgressionPanel initialDisc={disc} />)
      expect(html).not.toMatch(/\bstyle\s*=/i)
      expect(html).not.toContain('/256')
      expect(html).toContain('aria-pressed="true"')
      expect(html).toContain(`Disc ${disc}`)
    }
  })

  it('renders CallShopChecklist cleanly with live progress count, 12 checkboxes, and zero inline styles', () => {
    const html = renderToStaticMarkup(
      <CallShopChecklist
        checkedRoutePickups={{ 'route-callshop-balamb': true, 'route-callshop-johnny': true }}
        onToggleRoutePickup={() => {}}
      />,
    )
    expect(html).not.toMatch(/\bstyle\s*=/i)
    expect(html).toContain('2/12 registered')
    expect(html).toContain('Esthar Shop!!!')
    expect(html).toContain('Cottage')
    expect(html).toContain('aria-live="polite"')
    expect(html).not.toMatch(/<label\b[^>]*>(?:(?!<\/label>)[\s\S])*?<button\b/i)
    expect(html).toContain('[--focus-ring-offset:-3px]')
  })
})
