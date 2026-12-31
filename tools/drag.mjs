// Exercise real touch pointer capture and browser hit testing at the current zoom.
export async function touchDrag(page) {
  const input = await page.context().newCDPSession(page)
  return async (
    from,
    to,
    { cancel = false, outside = false, inspect } = {},
  ) => {
    const team = page.locator('.hero')
    const source = await team.nth(from).boundingBox()
    const dest = await team.nth(to).boundingBox()
    const send = (type, touchPoints = []) =>
      input.send('Input.dispatchTouchEvent', { type, touchPoints })
    const point = (t) => [
      {
        x: source.x + source.width / 2 + (dest.x - source.x) * t,
        y: source.y + source.height * (outside ? 0.3 - t : 0.3),
      },
    ]
    await send('touchStart', point(0))
    for (const t of [0.3, 0.65, 1]) await send('touchMove', point(t))
    if (inspect) await inspect()
    await send(cancel ? 'touchCancel' : 'touchEnd')
  }
}
