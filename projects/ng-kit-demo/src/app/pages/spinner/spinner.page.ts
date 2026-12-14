import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SpinnerComponent } from '@js-smart/ng-kit';
import { DocPage } from '../../shared/doc-page.component';
import { DemoCard } from '../../shared/demo-card.component';
import { buildDemoConfig } from '../../shared/build-demo-config';

const MATERIAL_CODE = `import { Component } from '@angular/core';
import { SpinnerComponent } from '@js-smart/ng-kit';

@Component({
	selector: 'app-spinner-demo',
	imports: [SpinnerComponent],
	template: \`
			<spinner
				[bootstrapSpinner]="false"
				[diameter]="40"
				[strokeWidth]="4"
				label="Loading results"
				style="--mat-progress-spinner-active-indicator-color: var(--mat-sys-tertiary, rebeccapurple)" />
	\`,
})
export class SpinnerDemoComponent {}`;

const DEFAULT_CODE = `import { Component } from '@angular/core';
import { SpinnerComponent } from '@js-smart/ng-kit';

@Component({
	selector: 'app-spinner-default',
	imports: [SpinnerComponent],
	template: \`
		<spinner [bootstrapSpinner]="false" />
	\`,
})
export class SpinnerDefaultComponent {}`;

/** StackBlitz config for the Material spinner card — class name matches PascalCase(componentName). */
const defaultConfig = buildDemoConfig({
	title: 'Material spinner',
	componentName: 'spinner-default',
	code: DEFAULT_CODE,
});

/** StackBlitz config for the custom size/color/stroke card — class name matches PascalCase(componentName). */
const materialConfig = buildDemoConfig({
	title: 'Custom size, color & stroke',
	componentName: 'spinner-demo',
	code: MATERIAL_CODE,
});

/**
 * Gallery page for the Spinner component: a lead paragraph, an overview
 * section, live examples wrapped in <demo-card>, and an API reference.
 */
@Component({
	selector: 'ng-kit-spinner-page',
	imports: [DocPage, SpinnerComponent, DemoCard],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<doc-page title="Spinner">
			<p docLead>
				A thin wrapper around the Angular Material progress spinner. Provides a simple way to customize size, color, and stroke width, with
				an optional Bootstrap spinner fallback.
			</p>

			<div docOverview>
				<section class="page-section">
					<h2>Overview</h2>
					<p>
						Import <code>SpinnerComponent</code> and drop the <code>&lt;spinner&gt;</code> element into any standalone component. By default
						<code>bootstrapSpinner</code> is <code>true</code>, which renders a Bootstrap spinner (requires Bootstrap CSS). Set
						<code>bootstrapSpinner</code> to <code>false</code> to render the Angular Material <code>mat-spinner</code> instead, then tune
						it with <code>diameter</code> and <code>strokeWidth</code>. Set <code>label</code> to describe the active operation.
					</p>
					<ul>
						<li>Tree-shakable: only the imported features are included in your bundle.</li>
						<li>Fully configurable for size, color, and stroke width.</li>
						<li>Follows Angular Material and WCAG accessibility best practices with semantic markup and ARIA attributes.</li>
					</ul>
				</section>
			</div>

			<div docExamples>
				<demo-card
					title="Material spinner"
					anchorId="material-spinner"
					description="The Angular Material spinner with default diameter, primary color, and default stroke width."
					[props]="['bootstrapSpinner']"
					[code]="defaultCode"
					[stackblitz]="defaultConfig">
					<spinner [bootstrapSpinner]="false" />
				</demo-card>

				<demo-card
					title="Custom size, color &amp; stroke"
					anchorId="custom-size-color-stroke"
					description="Tune the Material spinner with a smaller diameter, the Material 3 tertiary color, and a thinner stroke."
					[props]="['bootstrapSpinner', 'diameter', 'strokeWidth', 'label']"
					[code]="materialCode"
					[stackblitz]="materialConfig">
					<spinner
						[bootstrapSpinner]="false"
						[diameter]="40"
						[strokeWidth]="4"
						label="Loading results"
						style="--mat-progress-spinner-active-indicator-color: var(--mat-sys-tertiary, rebeccapurple)" />
				</demo-card>
			</div>

			<div docApi>
				<h3>Selectors</h3>
				<p><code>spinner</code>, <code>lib-spinner</code></p>

				<h3>Inputs</h3>
				<table class="api-table">
					<thead>
						<tr>
							<th>Name</th>
							<th>Type</th>
							<th>Default</th>
							<th>Description</th>
						</tr>
					</thead>
					<tbody>
						<tr>
							<td><code>bootstrapSpinner</code></td>
							<td><code>boolean</code></td>
							<td><code>true</code></td>
							<td>Use the Bootstrap spinner when <code>true</code>, otherwise the Angular Material spinner</td>
						</tr>
						<tr>
							<td><code>diameter</code></td>
							<td><code>number</code></td>
							<td><code>50</code></td>
							<td>Diameter of the Material spinner (px)</td>
						</tr>
						<tr>
							<td><code>color</code></td>
							<td><code>ThemePalette</code></td>
							<td><code>'primary'</code></td>
							<td>Material 2 palette (<code>'primary'</code>, <code>'accent'</code>, <code>'warn'</code>)</td>
						</tr>
						<tr>
							<td><code>strokeWidth</code></td>
							<td><code>number</code></td>
							<td><code>5</code></td>
							<td>Stroke width of the Material spinner</td>
						</tr>
						<tr>
							<td><code>label</code></td>
							<td><code>string</code></td>
							<td><code>'Loading…'</code></td>
							<td>Loading message for assistive technology, in either variant</td>
						</tr>
					</tbody>
				</table>
				<p class="api-note">
					Set <code>bootstrapSpinner</code> to <code>false</code> to use the Angular Material spinner. The Bootstrap variant requires
					Bootstrap CSS to be present in your application.
				</p>
			</div>
		</doc-page>
	`,
	styles: `
		:host {
			display: block;
		}

		.page-title {
			margin-block-end: 0.5rem;
		}

		.page-lead {
			color: var(--gallery-text-muted);
			margin-block-end: 2rem;
		}

		.readout {
			margin-top: 12px;
			color: var(--gallery-text-muted);
			font-size: 14px;
		}
	`,
})
export class SpinnerPage {
	protected readonly materialCode = MATERIAL_CODE;
	protected readonly defaultCode = DEFAULT_CODE;
	protected readonly defaultConfig = defaultConfig;
	protected readonly materialConfig = materialConfig;
}
