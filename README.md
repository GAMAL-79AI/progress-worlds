# Progress Worlds

**Progress bars that grow.** Instead of a bar filling from left to right, progress is a small world coming to life:

| | World | What grows |
|---|---|---|
| ◯ | `enso` | A circle of ink, drawn stroke by stroke until the brush runs dry |
| ≋ | `garden` | A sand garden raked row by row, with rings around the stones |
| ✦ | `lighthouse` | A beam that reaches further while the stars come out, and a boat comes home |
| ⋆ | `constellation` | A constellation, one star at a time |
| △ | `summit` | A path climbing a contour map to the flag at the top |

![Progress Worlds: five worlds growing from 0 to 100%](docs/demo.gif)

**[Try it in the playground →](https://gamal-79ai.github.io/progress-worlds/)**

One custom element. No dependencies, no build step, about 7 KB gzipped. It works in any framework, or none.

## Use it

```html
<script type="module" src="https://cdn.jsdelivr.net/gh/GAMAL-79AI/progress-worlds/src/progress-world.js"></script>

<progress-world world="garden" value="18" max="30"></progress-world>
```

It works like `<progress>`: change `value` and the world grows, with a short animation.

```js
const el = document.querySelector('progress-world');
el.value = 19;                                   // grows to the next step
el.addEventListener('complete', () => party());  // fires once when it reaches max
```

## Attributes

| Attribute | What it does | Default |
|---|---|---|
| `world` | `enso`, `garden`, `lighthouse`, `constellation` or `summit` | `enso` |
| `value` | How far along. A number, or a percentage like `60%` | `0` |
| `max` | The value that means done, like a 30-day program | `1` |
| `mood` | `calm`, `bright`, `low` or `focused`: the colours and the pace | `calm` |
| `breathe` | The world gently swells: 4 seconds in, 4 seconds out | off |
| `label` | What screen readers call it | the world's name |

## Styling

```css
progress-world {
  --pw-size: 220px;     /* width and height */
  --pw-radius: 50%;     /* corner rounding of the frame */
  --pw-paper: #fffaf0;  /* your own colours, instead of the mood's */
  --pw-ink: #1b1b1b;
  --pw-accent: #ff5a36;
  --pw-soft: #c9c2b3;
}
progress-world::part(world) { box-shadow: 0 20px 40px -20px #0006; }
```

## Accessibility

- It is a real progress bar for screen readers (`role="progressbar"`, `aria-valuenow`), and the value is said in words: “8 of 14 rows raked”, “5 of 9 stars lit”.
- With reduced motion turned on, nothing loops or animates.
- The drawing is decoration (`aria-hidden`); the meaning is always in the attributes.

## Where it fits

Habit and streak apps, courses and lessons, fitness programs, reading goals, onboarding checklists, savings goals, meditation and journaling apps. Anywhere a person is on a journey and a plain bar feels like a loading screen.

## Make a world

Every world is one function that returns SVG for a value from 0 to 1. Copy [`worlds/_template.js`](worlds/_template.js), draw, and register it:

```js
import { ProgressWorld } from './src/progress-world.js';
ProgressWorld.register('tide', { label: 'Tide', text: v => `${Math.round(v * 100)}% in`, render({ v, p }) { /* return SVG */ } });
```

New worlds are very welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Development

There is nothing to install. Serve the folder and open it:

```sh
python -m http.server 8080
# http://localhost:8080/            the playground
# http://localhost:8080/tests/sheet.html   every world at every stage
```

## License

MIT. Made by [79 Elements](https://79elements.com), the studio that turns an idea into a complete, tested app. These worlds come from how we draw progress in our own apps.
