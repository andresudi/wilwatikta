# Notices

## Hoshi-no-Tani raw-source snapshot

Wilwatikta is a transformed work informed by the public CodePen **Hoshi-no-Tani – The Valley of Stars** by Lentils (`lentils801`):

- Pen: https://codepen.io/editor/lentils801/pen/019f9b4b-10d7-7f77-817f-f4eb83fdb289
- CodePen MIT evidence: https://blog.codepen.io/docs/pens/licensing/
- Canonical snapshot SHA-256: `22df19ca529306eb4c9742fedbbc3fa6b0d0d78e3985e064b180b192ef8dab41`

The raw source snapshot contains the following files:

| File | SHA-256 |
| --- | --- |
| `index.html` | `b6522eafaac66bb5bb2ab3ec6a088bb29ded9ad421c828097338831716f1b07c` |
| `package.json` | `fcf2761516389d21ecfe3dfd1d433f013f8e80f23bdd2975bcc280998ca4b6fc` |
| `script.js` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `style.css` | `99e9be0f5442fd8071b881ccba21b25cc5a9448a8e81ac7ceee5486a4fd2e1d0` |

The root `LICENSE` applies to project-owned Wilwatikta code and documentation. The preserved raw snapshot and its attribution are documented separately in `third_party/hoshi-no-tani/SOURCE.md`.

## Application and development dependencies

This section concerns dependencies used to build or distribute the Wilwatikta application. It is separate from the quarantined CodePen source snapshot above; declaration-only development dependencies are explicitly identified as not bundled.

### three@0.185.1

Wilwatikta imports the `three` runtime package, resolved by `pnpm-lock.yaml` to version `0.185.1`. Three.js is MIT licensed.

- Package release: https://www.npmjs.com/package/three/v/0.185.1
- Upstream source (r185): https://github.com/mrdoob/three.js/tree/r185
- Upstream MIT license (r185): https://raw.githubusercontent.com/mrdoob/three.js/r185/LICENSE

### @types/three@0.185.1

`@types/three` is a development-only TypeScript declaration package. It is used for type checking and is not bundled into the production browser application. The lockfile resolves it to `0.185.1`; its upstream DefinitelyTyped project is MIT licensed.

- Package release: https://www.npmjs.com/package/@types/three/v/0.185.1
- Upstream declarations: https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/three
- Upstream MIT license: https://raw.githubusercontent.com/DefinitelyTyped/DefinitelyTyped/master/LICENSE

### @types/node@26.1.2

`@types/node` is a development-only TypeScript declaration package. It type-checks the source-manifest integrity test's Node built-in imports and is not bundled into the production browser application. The lockfile resolves it to `26.1.2`; its upstream DefinitelyTyped project is MIT licensed.

- Package release: https://www.npmjs.com/package/@types/node/v/26.1.2
- Upstream declarations: https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/node
- Upstream MIT license: https://raw.githubusercontent.com/DefinitelyTyped/DefinitelyTyped/master/LICENSE
