### channel-reads-dom-from-payload
`op:channel-reads-dom-from-payload` · core · FORM

A channel never queries the document: DOM values reach it in a ChannelPayload sent by a view — the element's dataset, payload fields, or sendInfoToChannel. A channel method reads what its payload carries, never what the document holds.

**Prior override:** Naive prior treats a channel as a controller entitled to look at the page. The view owns its DOM; anything a channel needs from the DOM is the view's to send. A channel that queries the document couples its state to render timing: it breaks on views not yet born, reads stale nodes after a dispose, and asserts what no payload witnessed.

**Example** _(constructed)_:
```js
// WRONG — the channel reaches into the page
static channelDrawer$OnRouteChange(e) {
  const open = document.querySelector('.menu-drawer.open'); // a query of the document
}

// RIGHT — the view that owns the drawer sends what the channel needs
// view: broadcastEvents() { return [['.menu-toggle', 'click']]; }
static channelDrawer$OnToggle(e) {
  const { menuState } = e.payload; // the view sent it; srcElement rides along
}
```
**Refs:** ref:ChannelPayload.constructor, ref:ViewStream.sendInfoToChannel, ref:Channel.onViewStreamInfo, 01:behavior-lives-in-channels-and-their-traits

**Caveats:**
- SCOPE: an element reference the payload carries (srcElement, e.event.target) is payload data — reading it in a channel method is fine. The rule bars document lookups in channel scripts: querySelector(All), getElementById / getElementsBy*, body, documentElement, activeElement, forms, images, links.
- CHECKED BY A SCRIPT. `spynejs-grammar check` (rule `channel-reads-dom-from-payload`) reads a project's own source for the forms of this that a script can decide, and a project's `npm test` fails where one is found. It does not check the rest of this card. A deliberate exception is declared in a comment on the line or the line above, `// conformance-allow channel-reads-dom-from-payload: <the reason>`, and is printed on every run.

