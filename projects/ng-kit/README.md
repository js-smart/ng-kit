# NG Kit

Standalone Angular components, directives, and utilities — signals-first and built on Angular Material.

[![CI](https://github.com/js-smart/ng-kit/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/js-smart/ng-kit/actions/workflows/build.yml)
[![npm](https://img.shields.io/npm/v/@js-smart/ng-kit)](https://www.npmjs.com/package/@js-smart/ng-kit)

## Installation

This release requires **Angular 22.x**. Library majors track Angular majors — see the [compatibility matrix](https://ng-kit.netlify.app/installation).

```shell
pnpm add @js-smart/ng-kit @angular/material @angular/cdk
# or: npm i @js-smart/ng-kit @angular/material @angular/cdk
```

## Documentation

Examples and API docs: **[https://ng-kit.netlify.app/](https://ng-kit.netlify.app/)**

To use the built-in snack bar colors, import the stylesheet globally alongside your Angular Material theme.

```css
@import '@js-smart/ng-kit/snack-bar.css';
```

### Unreleased compatibility notes

- **Printing** keeps the existing template bindings and imperative directive properties. The optional `paginator` binding is deprecated. Attach a paginator to the data source instead. `paginatorId` excludes controls from the snapshot even when printing just the current page. Set `hideMatTablePaginator` to print every row. Blocked popups and unexpected navigation are reported through Angular's `ErrorHandler`. Supply trusted application CSS. External stylesheet paths must resolve to HTTP or HTTPS.
- **Print styles** added directly to `printStyleArray` must be valid CSS. Replace legacy comma-separated declarations with standard CSS such as `h1 { color: red; font-size: 12px }`. Commas in selectors and values such as `rgb(1, 2, 3)` are preserved.
- **Server-rendered buttons** initially show projected content. Generated icons, label overrides, and loading text appear after the first browser render. To reduce layout shifts, project the initial label and reserve space for the icon.
- **Button subclasses** retain their protected hooks. Custom `showNormalState` and `showLoadingState` overrides receive a content container. Use `this.elementRef.nativeElement` for the host itself. The base directive types the host as `HTMLElement`. Narrow it to `HTMLButtonElement` before accessing button-specific properties. Inline styles on Excel and PDF buttons now take precedence over the directive defaults.
- **Confirmation dialogs** retain the two-argument constructor. The confirm and cancel buttons return `true` and `false`. Escape and backdrop dismissal can return `undefined` when enabled.
- **Snack bar CSS** targeting the old message `label` must use `.message` instead. The `app-flex-center` class remains on the shared content element. Import only the public stylesheet shown above.
- **Autocomplete** supports an optional `getSelectionKey` for indexed selection across object refreshes. A custom `isOptionEqualToValue` takes precedence. The bare `autocompleteSuffix` attribute remains supported. Pass a projected `matSuffix` element to choose the target explicitly.

### Components

| Name                                                                 | Description                                              |
| -------------------------------------------------------------------- | -------------------------------------------------------- |
| [Autocomplete](https://ng-kit.netlify.app/autocomplete/introduction) | Signal-based autocomplete / combobox on Angular Material |
| [Buttons](https://ng-kit.netlify.app/buttons/introduction)           | Themed action buttons on a shared base                   |
| [Alert](https://ng-kit.netlify.app/alert)                            | Dismissible contextual alert banners                     |
| [Confirm Dialog](https://ng-kit.netlify.app/confirm-dialog)          | Material confirm dialog with a simple service API        |
| [Snack Bar](https://ng-kit.netlify.app/snack-bar)                    | Success / error snackbars                                |
| [Spinner](https://ng-kit.netlify.app/spinner)                        | Loading spinner                                          |

### Directives

| Name                                                                          | Description                                       |
| ----------------------------------------------------------------------------- | ------------------------------------------------- |
| [Ngx Print](https://ng-kit.netlify.app/ngx-print)                             | Print a DOM section                               |
| [Prevent Multiple Clicks](https://ng-kit.netlify.app/prevent-multiple-clicks) | Debounce rapid repeated clicks                    |
| [Autocomplete Suffix](https://ng-kit.netlify.app/autocomplete-suffix)         | Clear + dropdown suffix for Material autocomplete |

### Utilities

| Name                                                      | Description                                        |
| --------------------------------------------------------- | -------------------------------------------------- |
| [Progress Util](https://ng-kit.netlify.app/progress-util) | Track async progress state                         |
| [TanStack Query](https://ng-kit.netlify.app/query)        | Angular adapter (`injectQuery` / `injectMutation`) |

## Demo

Live site: **[https://ng-kit.netlify.app/](https://ng-kit.netlify.app/)**

To run the demo app locally:

```shell
pnpm install
pnpm start
```

Then open [http://localhost:4300](http://localhost:4300).

## License

[MIT](LICENSE)
