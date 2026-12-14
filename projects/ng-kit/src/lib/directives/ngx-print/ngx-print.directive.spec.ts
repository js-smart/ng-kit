import { Component, CSP_NONCE, ErrorHandler, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatPaginator } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { By } from '@angular/platform-browser';
import { NgxPrintDirective } from './ngx-print.directive';

@Component({
	imports: [NgxPrintDirective, MatPaginator],
	template: `
		<section id="report">
			<p>Report data</p>
			<span id="filter" style="display:inline-flex">Filter</span>
			<mat-paginator id="pages" />
		</section>
		<button
			ngxPrint
			[printSectionId]="id()"
			[printTitle]="title"
			[previewOnly]="preview()"
			[isMatTable]="true"
			[hideMatTablePaginator]="true"
			[matTableDataSource]="source"
			paginatorId="pages"
			inputFilterId="filter"
			[printStyle]="{ values: { p: { color: 'rgb(1, 2, 3)' } } }">
			Print
		</button>
	`,
})
class Host {
	readonly id = signal('report');
	readonly title: string = 'Report </title><b>plain text</b>';
	readonly preview = signal(true);
	readonly source = new MatTableDataSource<number>([1, 2, 3]);
}

describe('NgxPrintDirective', () => {
	let fixture: ComponentFixture<Host>;
	let popup: Window;
	let frame: HTMLIFrameElement;
	let button: HTMLButtonElement;
	let paginator: MatPaginator;
	let directive: NgxPrintDirective<number>;
	const handleError = vi.fn();

	beforeEach(async () => {
		handleError.mockClear();
		TestBed.configureTestingModule({
			providers: [
				{ provide: CSP_NONCE, useValue: 'print-test' },
				{ provide: ErrorHandler, useValue: { handleError } },
			],
		});
		fixture = TestBed.createComponent(Host);
		directive = fixture.debugElement.query(By.directive(NgxPrintDirective)).injector.get(NgxPrintDirective<number>);
		fixture.detectChanges();
		await fixture.whenStable();
		paginator = fixture.debugElement.query(By.directive(MatPaginator)).componentInstance;
		fixture.componentInstance.source.paginator = paginator;
		button = fixture.nativeElement.querySelector('button[ngxPrint]');
		frame = document.createElement('iframe');
		document.body.append(frame);
		popup = frame.contentWindow!;
		vi.spyOn(window, 'open').mockReturnValue(popup);
		vi.spyOn(popup, 'close').mockImplementation(() => undefined);
		vi.spyOn(popup, 'print').mockImplementation(() => undefined);
	});
	afterEach(() => {
		vi.restoreAllMocks();
		frame.remove();
	});

	it('previews plain titles and valid CSS, removes controls only from the copy and restores pagination', async () => {
		button.click();
		fixture.detectChanges();
		await fixture.whenStable();
		expect(popup.document.title).toBe(fixture.componentInstance.title);
		expect(popup.document.body.textContent).toContain('Report data');
		expect(popup.document.querySelector('script,b,#pages,#filter')).toBeNull();
		expect(popup.getComputedStyle(popup.document.querySelector('p')!).color).toBe('rgb(1, 2, 3)');
		expect(fixture.nativeElement.querySelector('#filter').style.display).toBe('inline-flex');
		expect(fixture.componentInstance.source.paginator).toBe(paginator);
		expect(popup.print).not.toHaveBeenCalled();
	});

	it('preserves commas in selectors and values supplied through printStyleArray', () => {
		directive.printStyleArray.push('h1, p { background-color: rgb(4, 5, 6); font-size: 12px }');
		button.click();
		fixture.detectChanges();
		const paragraph: HTMLParagraphElement = popup.document.querySelector('p')!;
		const styles: CSSStyleDeclaration = popup.getComputedStyle(paragraph);
		expect(styles.backgroundColor).toBe('rgb(4, 5, 6)');
		expect(styles.fontSize).toBe('12px');
	});

	it('leaves the table alone when the popup is blocked or the target is missing', async () => {
		vi.mocked(window.open).mockReturnValue(null);
		button.click();
		expect(fixture.componentInstance.source.paginator).toBe(paginator);
		fixture.componentInstance.id.set('missing');
		fixture.detectChanges();
		await fixture.whenStable();
		button.click();
		expect(window.open).toHaveBeenCalledTimes(1);
		expect(handleError).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining('popup') }));
	});

	it('excludes the configured controls but retains the current page without all-row printing', () => {
		expect(directive.printSectionId).toBe('report');
		directive.hideMatTablePaginator = false;
		directive.printTitle = 'Current page';
		fixture.detectChanges();
		directive.print();
		expect(directive.matTableDataSource.paginator).toBe(paginator);
		expect(popup.document.title).toBe('Current page');
		expect(popup.document.querySelector('#pages,#filter')).toBeNull();
		expect(popup.document.getElementById('report')).toBeTruthy();
	});

	it('restores the paginator when destroyed before capture', () => {
		const source = fixture.componentInstance.source;
		button.click();
		expect(source.paginator).toBeNull();
		fixture.destroy();
		expect(source.paginator).toBe(paginator);
		expect(popup.close).toHaveBeenCalledOnce();
	});

	it('reports snapshot failures, closes its popup and restores the paginator', async () => {
		const failure = new Error('Cannot copy report');
		vi.spyOn(popup.document.body, 'replaceChildren').mockImplementation(() => {
			throw failure;
		});
		button.click();
		fixture.detectChanges();
		await fixture.whenStable();
		expect(handleError).toHaveBeenCalledWith(failure);
		expect(popup.close).toHaveBeenCalledOnce();
		expect(directive.matTableDataSource.paginator).toBe(paginator);
	});

	it('leaves a replacement document alone and reports the interrupted print', async () => {
		const close = vi.fn();
		const substitute = { document: popup.document, closed: false, close };
		vi.mocked(window.open).mockReturnValue(substitute as unknown as Window);
		button.click();
		substitute.document = document.implementation.createHTMLDocument('Other page');
		fixture.detectChanges();
		await fixture.whenStable();
		expect(substitute.document.title).toBe('Other page');
		expect(close).not.toHaveBeenCalled();
		expect(handleError).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining('navigated away') }));
		expect(directive.matTableDataSource.paginator).toBe(paginator);
	});

	it('strips active content from the copy while preserving the source', () => {
		const section: HTMLElement = fixture.nativeElement.querySelector('#report');
		const span: HTMLElement = document.createElement('span');
		span.setAttribute('onclick', '');
		span.setAttribute('data-example', 'safe');
		section.append(span, document.createElement('script'), document.createElement('template'));
		directive.hideMatTablePaginator = false;
		directive.print();
		expect(popup.document.querySelector('script,template,[onclick]')).toBeNull();
		expect(popup.document.querySelector('[data-example="safe"]')).not.toBeNull();
		expect(span.hasAttribute('onclick')).toBe(true);
	});

	it('resolves relative styles without URL.parse, filters malformed and non-HTTP URLs and uses the Angular nonce', () => {
		directive.styleSheetFile = 'http://[,data:text/css,about:blank,/print-test.css';
		directive.hideMatTablePaginator = false;
		if (typeof URL.parse === 'function') {
			vi.spyOn(URL, 'parse').mockImplementation(() => {
				throw new Error('Unsupported URL.parse');
			});
		}
		directive.print();
		const links = popup.document.querySelectorAll<HTMLLinkElement>('link');
		expect(links).toHaveLength(1);
		expect(links[0].href).toBe(new URL('/print-test.css', document.baseURI).href);
		expect(links[0].nonce).toBe('print-test');
		expect(popup.document.querySelector('style')?.nonce).toBe('print-test');
	});

	it('preserves stylesheet integrity, origin policy and original nonces', () => {
		const link: HTMLLinkElement = document.createElement('link');
		link.rel = 'stylesheet';
		link.href = '/source-test.css';
		link.integrity = 'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
		link.crossOrigin = 'anonymous';
		link.nonce = 'source-nonce';
		link.media = 'print';
		const style: HTMLStyleElement = document.createElement('style');
		style.nonce = 'source-nonce';
		style.id = 'source-style';
		fixture.nativeElement.append(link, style);
		directive.useExistingCss = true;
		directive.hideMatTablePaginator = false;
		directive.print();
		const copy = popup.document.querySelector<HTMLLinkElement>('link[href$="source-test.css"]');
		expect(copy?.integrity).toBe(link.integrity);
		expect(copy?.crossOrigin).toBe('anonymous');
		expect(copy?.media).toBe('print');
		expect(copy?.nonce).toBe('source-nonce');
		expect(popup.document.getElementById('source-style')?.nonce).toBe('source-nonce');
	});

	it('prints once after the snapshot is ready', async () => {
		fixture.componentInstance.preview.set(false);
		fixture.detectChanges();
		await fixture.whenStable();
		button.click();
		fixture.detectChanges();
		await fixture.whenStable();
		await vi.waitFor(() => expect(popup.print).toHaveBeenCalledTimes(1));
		expect(fixture.componentInstance.source.paginator).toBe(paginator);
	});
});
