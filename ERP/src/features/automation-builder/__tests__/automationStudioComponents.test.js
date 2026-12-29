import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const studioDir = path.resolve(__dirname, '../components/studio');
const pagePath = path.resolve(__dirname, '../pages/AutomationListPage.jsx');
const emptyStatePath = path.resolve(__dirname, '../components/common/EmptyState.jsx');

describe('Automation Studio Component Refactor & Nexmool Theme Compliance Suite', () => {
  it('1. Exports standard status filter list and trigger icons cleanly', () => {
    const toolbarSrc = fs.readFileSync(path.join(studioDir, 'AutomationFilterToolbar.jsx'), 'utf8');
    assert.ok(
      toolbarSrc.includes("export const AUTOMATION_STATUS_FILTERS = ['ALL', 'ACTIVE', 'DRAFT', 'INACTIVE']"),
      'AutomationFilterToolbar must export standard status filters'
    );
    const cardSrc = fs.readFileSync(path.join(studioDir, 'WorkflowTemplateCard.jsx'), 'utf8');
    ['ERP_EVENT', 'WEBHOOK', 'SCHEDULE', 'MANUAL'].forEach((type) => {
      assert.ok(cardSrc.includes(`'${type}'`), `WorkflowTemplateCard must handle trigger type ${type}`);
    });
  });

  it('2. Uses shared Nexmool ERP theme tokens and removes off-theme indigo-600 accents', () => {
    const filesToCheck = [
      path.join(studioDir, 'AutomationStudioHeader.jsx'),
      path.join(studioDir, 'AutomationFilterToolbar.jsx'),
      path.join(studioDir, 'WorkflowTemplateCard.jsx'),
      path.join(studioDir, 'CreateWorkflowModal.jsx'),
      emptyStatePath,
      pagePath,
    ];

    filesToCheck.forEach((filePath) => {
      const src = fs.readFileSync(filePath, 'utf8');
      assert.equal(
        src.includes('indigo-600'),
        false,
        `${path.basename(filePath)} must not use off-theme indigo-600 accents`
      );
    });

    const headerSrc = fs.readFileSync(path.join(studioDir, 'AutomationStudioHeader.jsx'), 'utf8');
    assert.ok(headerSrc.includes('PageHeader'), 'AutomationStudioHeader must wrap shared PageHeader');
    assert.ok(headerSrc.includes('Button'), 'AutomationStudioHeader must use shared Button');
  });

  it('3. Enforces card 2-line title wrapping, min-w-[130px] folder selector, Delete Folder, and responsive grid', () => {
    const cardSrc = fs.readFileSync(path.join(studioDir, 'WorkflowTemplateCard.jsx'), 'utf8');
    assert.ok(cardSrc.includes('min-w-0'), 'Card must use min-w-0 to prevent horizontal overflow');
    assert.ok(cardSrc.includes('line-clamp-2'), 'Card title and description must use line-clamp-2');
    assert.ok(cardSrc.includes('leading-snug'), 'Card title must use leading-snug for clean 2-line wrapping');
    assert.ok(cardSrc.includes('shrink-0'), 'Status badges must use shrink-0 so they never clip');
    assert.ok(cardSrc.includes('leading-relaxed'), 'Description must use leading-relaxed to prevent bottom clipping');
    assert.ok(cardSrc.includes('min-w-[140px]'), 'Folder selector must have min-w-[140px] so folder names never clip to ".."');
    assert.equal(cardSrc.includes('max-w-[200px]'), false, 'Card title must not hardcode narrow max-w-[200px]');

    const folderSectionSrc = fs.readFileSync(path.join(studioDir, 'WorkflowFolderSection.jsx'), 'utf8');
    assert.ok(
      folderSectionSrc.includes('grid-cols-1 md:grid-cols-2 xl:grid-cols-3'),
      'WorkflowFolderSection must use responsive 1/2/3 column grid'
    );
    assert.ok(
      folderSectionSrc.includes('Delete Folder'),
      'WorkflowFolderSection must expose Delete Folder action for custom folders'
    );

    const pageSrc = fs.readFileSync(pagePath, 'utf8');
    assert.ok(
      pageSrc.includes('WorkflowFolderSection'),
      'AutomationListPage must render WorkflowFolderSection groups'
    );
    assert.ok(
      pageSrc.includes('activeCompanyId'),
      'AutomationListPage must scope workflow fetching by activeCompanyId on tenant switch'
    );
  });

  it('4. Uses shared CustomSelect (portal, checkmark, chevron rotation) with zero native <select> across automation-builder', () => {
    const featureRoot = path.resolve(__dirname, '..');
    const collectSourceFiles = (dir) => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      const results = [];
      for (const entry of entries) {
        if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          results.push(...collectSourceFiles(fullPath));
        } else if (/\.(jsx?|tsx?)$/.test(entry.name)) {
          results.push(fullPath);
        }
      }
      return results;
    };

    const sourceFiles = collectSourceFiles(featureRoot);
    assert.ok(sourceFiles.length > 0, 'Expected automation-builder source files');
    for (const filePath of sourceFiles) {
      const src = fs.readFileSync(filePath, 'utf8');
      assert.equal(
        /<select[\s>]/i.test(src),
        false,
        `${path.relative(featureRoot, filePath)} must not render native <select>`
      );
    }

    const cardSrc = fs.readFileSync(path.join(studioDir, 'WorkflowTemplateCard.jsx'), 'utf8');
    const modalSrc = fs.readFileSync(path.join(studioDir, 'CreateWorkflowModal.jsx'), 'utf8');
    const inspectorSrc = fs.readFileSync(path.resolve(featureRoot, 'components/inspector/NodeInspector.jsx'), 'utf8');
    const testRunModalSrc = fs.readFileSync(path.resolve(featureRoot, 'components/execution/TestRunModal.jsx'), 'utf8');
    const customSelectPath = path.resolve(__dirname, '../../../components/common/CustomSelect.jsx');
    const customSelectSrc = fs.readFileSync(customSelectPath, 'utf8');

    assert.ok(cardSrc.includes('CustomSelect'), 'WorkflowTemplateCard must use shared CustomSelect');
    assert.ok(cardSrc.includes('e.stopPropagation()'), 'WorkflowTemplateCard folder selector must stop click propagation');
    assert.ok(modalSrc.includes('CustomSelect'), 'CreateWorkflowModal must use shared CustomSelect');
    assert.ok(inspectorSrc.includes('CustomSelect'), 'NodeInspector must use shared CustomSelect');
    assert.ok(testRunModalSrc.includes('CustomSelect'), 'TestRunModal must use shared CustomSelect');

    assert.ok(customSelectSrc.includes('createPortal'), 'CustomSelect must render floating menu via portal to avoid overflow clipping');
    assert.ok(customSelectSrc.includes('<Check'), 'CustomSelect must render trailing checkmark on active option');
    assert.ok(customSelectSrc.includes('rotate-180'), 'CustomSelect must animate chevron rotation');
    assert.ok(customSelectSrc.includes('Escape'), 'CustomSelect must close on Escape key');
  });

  it('5. Renders Explorer-style ("This PC") folder icon grid with breadcrumb Back navigation', () => {
    const folderGridSrc = fs.readFileSync(path.join(studioDir, 'WorkflowFolderGrid.jsx'), 'utf8');
    const pageSrc = fs.readFileSync(pagePath, 'utf8');

    assert.ok(folderGridSrc.includes('ExplorerFolderIcon'), 'WorkflowFolderGrid must render classic Explorer folder icons');
    assert.ok(folderGridSrc.includes('All Folders'), 'WorkflowFolderGrid must render All Folders breadcrumb when opened');
    assert.ok(folderGridSrc.includes('onCloseFolder'), 'WorkflowFolderGrid must support Back navigation to root folders');
    assert.ok(folderGridSrc.includes('Delete Folder'), 'WorkflowFolderGrid must support Delete Folder for custom folders');
    assert.ok(pageSrc.includes('WorkflowFolderGrid'), 'AutomationListPage must render WorkflowFolderGrid');
    assert.ok(pageSrc.includes('openedFolder'), 'AutomationListPage must track openedFolder state');
  });
});
