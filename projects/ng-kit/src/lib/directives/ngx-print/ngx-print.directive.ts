import {
	afterNextRender,
	booleanAttribute,
	ChangeDetectorRef,
	CSP_NONCE,
	OnChanges,
	SimpleChanges,
	DestroyRef,
	Directive,
	DOCUMENT,
	ErrorHandler,
	inject,
	Injector,
	input,
	numberAttribute,
} from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { PrintOptions } from './print-options';

/** Selector-to-declaration mapping for trusted application print styles. */
export interface PrintStyleParams {
	values: Record<string, Record<string, string>>;
}

/** Print or preview a snapshot of an element, optionally including every page of a Material table. */
@Directive({
	selector: 'button[ngxPrint], button[print]',
	host: { '(click)': 'print()' },
})
export class NgxPrintDirective<T = unknown> implements OnChanges {
	readonly document: Document = inject(DOCUMENT);
	private readonly injector: Injector = inject(Injector);
	private readonly destroyRef: DestroyRef = inject(DestroyRef);
	private readonly cdr: ChangeDetectorRef = inject(ChangeDetectorRef);
	private readonly errors: ErrorHandler = inject(ErrorHandler);
	private readonly nonce: string | null = inject(CSP_NONCE, { optional: true });
	private capturing = false;

	/** ID of the section to copy. */
	printSectionId?: string;
	/** DOM ID of the section to include in the print window. */
	readonly printSectionIdInput = input<string>(undefined, { alias: 'printSectionId' });
	/** Plain text for the preview window title. */
	printTitle?: string;
	/** Plain-text title of the print window. */
	readonly printTitleInput = input<string>(undefined, { alias: 'printTitle' });
	/** Copy application styles and linked stylesheets. */
	useExistingCss = false;
	/** Copy enabled application styles and stylesheet links into the print window. */
	readonly useExistingCssInput = input(false, { alias: 'useExistingCss', transform: booleanAttribute });
	/** Extra delay in milliseconds after the page resources are ready. */
	printDelay = 0;
	/** Extra delay in milliseconds before invoking the print dialog. */
	readonly printDelayInput = input(0, { alias: 'printDelay', transform: numberAttribute });
	/** Table whose pagination is temporarily suspended when printing every row. */
	matTableDataSource!: MatTableDataSource<T>;
	/** Data source whose pagination is suspended for an all-row snapshot. */
	readonly matTableDataSourceInput = input<MatTableDataSource<T>>(undefined, { alias: 'matTableDataSource' });
	/** @deprecated The data source owns the active paginator. Omit this binding. */
	paginator!: MatPaginator;
	/** @deprecated Omit this binding. Attach the paginator to the Material table data source. */
	readonly paginatorInput = input<MatPaginator>(undefined, { alias: 'paginator' });
	/** ID of the paginator to exclude from the snapshot. */
	paginatorId = '';
	/** Exclude the paginator with this ID even when printing only the current page. */
	readonly paginatorIdInput = input('', { alias: 'paginatorId' });
	/** ID of the table filter to exclude from the snapshot. */
	inputFilterId = '';
	/** Omit the filter with this ID from Material table snapshots. */
	readonly inputFilterIdInput = input('', { alias: 'inputFilterId' });
	/** Enable Material table handling. */
	isMatTable = false;
	/** Enable Material table pagination and control exclusion. */
	readonly isMatTableInput = input(false, { alias: 'isMatTable', transform: booleanAttribute });
	/** Hide the paginator and render all rows. */
	hideMatTablePaginator = false;
	/** Print all rows and omit the paginator when Material table handling is enabled. */
	readonly hideMatTablePaginatorInput = input(false, { alias: 'hideMatTablePaginator', transform: booleanAttribute });
	/** Keep the preview open without invoking the system print dialog. */
	set previewOnly(value: boolean) {
		this.printOptions.previewOnly = value;
	}
	/** Leave the snapshot open without triggering the system print dialog. */
	readonly previewOnlyInput = input(false, { alias: 'previewOnly', transform: booleanAttribute });
	/** Additional trusted CSS rules for this snapshot. */
	printStyle?: PrintStyleParams;
	/** Trusted CSS rules keyed by selector for this snapshot. */
	readonly printStyleInput = input<PrintStyleParams>(undefined, { alias: 'printStyle' });
	/** Comma-separated stylesheet URLs. */
	styleSheetFile = '';
	/** Comma-separated HTTP(S) or relative stylesheet URLs. */
	readonly styleSheetFileInput = input('', { alias: 'styleSheetFile' });
	/** Complete CSS rules with standard declaration separators. Commas are preserved verbatim. */
	printStyleArray: string[] = [];
	/** Legacy options for callers that configure previews programmatically. */
	printOptions: PrintOptions = new PrintOptions();

	/** Mirror only changed template bindings so imperative assignments survive unrelated renders. */
	ngOnChanges(changes: SimpleChanges<NgxPrintDirective<T>>): void {
		if (changes.printSectionIdInput) {
			this.printSectionId = this.printSectionIdInput();
		}
		if (changes.printTitleInput) {
			this.printTitle = this.printTitleInput();
		}
		if (changes.useExistingCssInput) {
			this.useExistingCss = this.useExistingCssInput();
		}
		if (changes.printDelayInput) {
			this.printDelay = this.printDelayInput();
		}
		if (changes.matTableDataSourceInput) {
			this.matTableDataSource = this.matTableDataSourceInput()!;
		}
		if (changes.paginatorInput) {
			this.paginator = this.paginatorInput()!;
		}
		if (changes.paginatorIdInput) {
			this.paginatorId = this.paginatorIdInput();
		}
		if (changes.inputFilterIdInput) {
			this.inputFilterId = this.inputFilterIdInput();
		}
		if (changes.isMatTableInput) {
			this.isMatTable = this.isMatTableInput();
		}
		if (changes.hideMatTablePaginatorInput) {
			this.hideMatTablePaginator = this.hideMatTablePaginatorInput();
		}
		if (changes.previewOnlyInput) {
			this.previewOnly = this.previewOnlyInput();
		}
		if (changes.printStyleInput) {
			this.printStyle = this.printStyleInput();
		}
		if (changes.styleSheetFileInput) {
			this.styleSheetFile = this.styleSheetFileInput();
		}
	}

	/** Open synchronously during the click so popup blocking cannot leave a table unpaginated. */
	print(): void {
		const section: HTMLElement | null = this.document.getElementById(this.printSectionId ?? '');
		if (!section || this.capturing) {
			return;
		}
		const popup: Window | null | undefined = this.document.defaultView?.open('', '_blank', 'popup');
		if (!popup) {
			this.errors.handleError(new Error('NG Kit could not open the print window. Check your popup settings.'));
			return;
		}
		popup.opener = null;
		const doc: Document = popup.document;
		const source: MatTableDataSource<T> | undefined = this.isMatTable && this.hideMatTablePaginator ? this.matTableDataSource : undefined;
		const original: MatPaginator | null = source?.paginator ?? null;
		const capture = (): void => {
			try {
				if (!popup.closed) {
					void this.render(popup, doc, section).catch((error: unknown) => {
						if (this.sameDocument(popup, doc)) {
							popup.close();
						}
						this.errors.handleError(error);
					});
				}
			} finally {
				this.capturing = false;
				if (source && original && !source.paginator) {
					source.paginator = original;
				}
			}
		};
		if (!source || !original) {
			capture();
			return;
		}
		this.capturing = true;
		const unregister: () => void = this.destroyRef.onDestroy(() => {
			if (!source.paginator) {
				source.paginator = original;
			}
			if (this.sameDocument(popup, doc)) {
				popup.close();
			}
		});
		source.paginator = null;
		afterNextRender(
			() => {
				unregister();
				capture();
			},
			{ injector: this.injector },
		);
		this.cdr.markForCheck();
	}

	private sameDocument(popup: Window, doc: Document): boolean {
		try {
			return !popup.closed && popup.document === doc;
		} catch {
			// A cross-origin navigation also replaces the document.
			return false;
		}
	}

	private async render(popup: Window, doc: Document, section: HTMLElement): Promise<void> {
		if (!this.sameDocument(popup, doc)) {
			throw new Error('The print window navigated away before the snapshot was ready.');
		}
		doc.title = this.printTitle ?? '';
		doc.documentElement.lang = this.document.documentElement.lang || 'en';
		const policy: HTMLMetaElement = doc.createElement('meta');
		policy.httpEquiv = 'Content-Security-Policy';
		policy.content = "script-src 'none'; object-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'";
		doc.head.append(policy);
		const resources: Promise<void>[] = [];
		if (this.useExistingCss) {
			for (const node of Array.from(this.document.querySelectorAll<HTMLStyleElement | HTMLLinkElement>('style,link[rel~="stylesheet"]'))) {
				if (node.disabled) {
					continue;
				}
				if (node instanceof HTMLLinkElement) {
					this.addStylesheet(doc, node.href, resources, node);
				} else {
					const copy: HTMLStyleElement = doc.importNode(node, true);
					if (node.nonce) {
						copy.nonce = node.nonce;
					}
					doc.head.append(copy);
				}
			}
		}
		for (const url of this.styleSheetFile.split(',')) {
			if (url.trim()) {
				this.addStylesheet(doc, url.trim(), resources);
			}
		}
		const styles: HTMLStyleElement = doc.createElement('style');
		if (this.nonce) {
			styles.nonce = this.nonce;
		}
		const rules: string[] = Object.entries(this.printStyle?.values ?? {}).map(([selector, properties]) => {
			const declarations: string[] = Object.entries(properties).map(([key, value]) => key + ':' + value);
			return selector + '{' + declarations.join(';') + '}';
		});
		styles.textContent = [...this.printStyleArray, ...rules].join('\n');
		doc.head.append(styles);
		// Strip active content in an inert document before inserting any nodes into the popup.
		const copy: HTMLElement = this.document.implementation.createHTMLDocument().importNode(section, true);
		const excluded: string[] = this.isMatTable ? [this.inputFilterId, this.paginatorId] : [];
		if (this.isMatTable && this.hideMatTablePaginator && !this.paginatorId) {
			copy.querySelector('mat-paginator')?.remove();
		}
		for (const element of [copy, ...Array.from(copy.querySelectorAll('*'))]) {
			if (element.matches('script,iframe,object,embed,base,meta,link,template') || (element.id && excluded.includes(element.id))) {
				if (element === copy) {
					throw new Error('Invalid print section');
				}
				element.remove();
				continue;
			}
			for (const name of element.getAttributeNames()) {
				if (/^(on|srcdoc$|action$|formaction$)/i.test(name)) {
					element.removeAttribute(name);
				}
			}
		}
		doc.body.replaceChildren(copy);
		if (this.printOptions.previewOnly) {
			return;
		}
		for (const image of Array.from(doc.images)) {
			image.loading = 'eager';
			if (!image.complete) {
				resources.push(this.ready(image));
			}
		}
		const delay: number = this.printDelay;
		// A blocked stylesheet or font can stay pending indefinitely in a blank popup.
		// Ready pages print immediately. Slow pages fall back to the available styles.
		let timeout: ReturnType<typeof setTimeout> | undefined;
		try {
			await Promise.race([
				Promise.all(resources).then(() => doc.fonts.ready),
				new Promise<void>((resolve) => {
					timeout = setTimeout(resolve, 5000);
				}),
			]);
		} finally {
			clearTimeout(timeout);
		}
		if (delay > 0) {
			await new Promise<void>((resolve) => setTimeout(resolve, delay));
		}
		if (popup.closed) {
			return;
		}
		if (!this.sameDocument(popup, doc)) {
			throw new Error('The print window navigated away before printing.');
		}
		popup.addEventListener('afterprint', () => popup.close(), { once: true });
		popup.print();
	}

	private addStylesheet(doc: Document, path: string, resources: Promise<void>[], source?: HTMLLinkElement): void {
		let url: URL;
		try {
			url = new URL(path, this.document.baseURI);
		} catch {
			return;
		}
		if (!['http:', 'https:'].includes(url.protocol)) {
			return;
		}
		const link: HTMLLinkElement = doc.createElement('link');
		link.rel = 'stylesheet';
		link.href = url.href;
		if (source) {
			link.media = source.media;
			link.integrity = source.integrity;
			link.referrerPolicy = source.referrerPolicy;
			if (source.crossOrigin !== null) {
				link.crossOrigin = source.crossOrigin;
			}
		}
		const nonce: string | null = source ? source.nonce || null : this.nonce;
		if (nonce) {
			link.nonce = nonce;
		}
		resources.push(this.ready(link));
		doc.head.append(link);
	}

	private ready(resource: HTMLElement): Promise<void> {
		return new Promise<void>((resolve) => {
			resource.addEventListener('load', () => resolve(), { once: true });
			resource.addEventListener('error', () => resolve(), { once: true });
		});
	}
}
