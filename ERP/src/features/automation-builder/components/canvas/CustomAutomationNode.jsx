import React, { memo } from 'react';
import { Handle, Position, useReactFlow } from '@xyflow/react';
import { getNodeMetadata } from '../../registry/nodeRegistry.js';
import { CATEGORY_METADATA } from '../../constants/nodeTypes.js';
import {
  FLOWCHART_SHAPES,
  getFlowchartShapeForNode,
  getFlowchartShapeLabel,
} from '../../utils/flowchartShapes.js';
import { AlertCircle, CheckCircle2, Clock, XCircle, Diamond, Trash2 } from 'lucide-react';

const SHAPE_SVG_STROKE = {
  [FLOWCHART_SHAPES.DECISION]: {
    default: 'stroke-amber-400 dark:stroke-amber-600',
    selected: 'stroke-amber-500',
    fill: 'fill-white dark:fill-slate-900',
  },
  [FLOWCHART_SHAPES.DATA]: {
    default: 'stroke-sky-400 dark:stroke-sky-600',
    selected: 'stroke-sky-500',
    fill: 'fill-white dark:fill-slate-900',
  },
  [FLOWCHART_SHAPES.DELAY]: {
    default: 'stroke-amber-400 dark:stroke-amber-600',
    selected: 'stroke-amber-500',
    fill: 'fill-white dark:fill-slate-900',
  },
  [FLOWCHART_SHAPES.DOCUMENT]: {
    default: 'stroke-purple-400 dark:stroke-purple-600',
    selected: 'stroke-purple-500',
    fill: 'fill-white dark:fill-slate-900',
  },
  [FLOWCHART_SHAPES.CONNECTOR]: {
    default: 'stroke-purple-400 dark:stroke-purple-600',
    selected: 'stroke-purple-500',
    fill: 'fill-white dark:fill-slate-900',
  },
};

function FlowchartShapeBackdrop({ shape, selected }) {
  const colors = SHAPE_SVG_STROKE[shape];
  if (!colors) return null;

  const strokeClass = selected ? colors.selected : colors.default;
  const commonProps = {
    vectorEffect: 'non-scaling-stroke',
    strokeWidth: selected ? 2.5 : 2,
    className: `${colors.fill} ${strokeClass} transition-colors duration-150`,
  };

  if (shape === FLOWCHART_SHAPES.DECISION) {
    return (
      <svg
        viewBox="0 0 280 148"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-xs"
        aria-hidden="true"
      >
        <polygon points="140,2 278,74 140,146 2,74" {...commonProps} />
      </svg>
    );
  }

  if (shape === FLOWCHART_SHAPES.DATA) {
    return (
      <svg
        viewBox="0 0 280 120"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-xs"
        aria-hidden="true"
      >
        <polygon points="22,2 278,2 258,118 2,118" {...commonProps} />
      </svg>
    );
  }

  if (shape === FLOWCHART_SHAPES.DELAY) {
    return (
      <svg
        viewBox="0 0 280 120"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-xs"
        aria-hidden="true"
      >
        <path
          d="M 6,2 L 210,2 C 258,2 278,26 278,60 C 278,94 258,118 210,118 L 6,118 Q 2,118 2,114 L 2,6 Q 2,2 6,2 Z"
          {...commonProps}
        />
      </svg>
    );
  }

  if (shape === FLOWCHART_SHAPES.DOCUMENT) {
    return (
      <svg
        viewBox="0 0 280 120"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-xs"
        aria-hidden="true"
      >
        <path
          d="M 4,2 L 276,2 Q 278,2 278,4 L 278,104 C 232,88 186,118 140,118 C 94,118 48,124 2,112 L 2,4 Q 2,2 4,2 Z"
          {...commonProps}
        />
      </svg>
    );
  }

  if (shape === FLOWCHART_SHAPES.CONNECTOR) {
    return (
      <svg
        viewBox="0 0 280 120"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-xs"
        aria-hidden="true"
      >
        <polygon points="18,2 262,2 278,60 262,118 18,118 2,60" {...commonProps} />
      </svg>
    );
  }

  return null;
}

function getSummaryChipText(nodeType, configuration, meta) {
  if (!configuration || Object.keys(configuration).length === 0) return null;
  if (nodeType === 'transform:set' && configuration.values && typeof configuration.values === 'object') {
    const keys = Object.keys(configuration.values);
    return keys.length > 0 ? `Sets: ${keys.join(', ')}` : 'Set Variables';
  }
  if (nodeType === 'flow:delay' && configuration.duration) {
    return `Wait ${configuration.duration} ${String(configuration.unit || 'MINUTES').toLowerCase()}`;
  }
  if (nodeType === 'connector:email') {
    return configuration.recipient || configuration.subject || meta?.description || 'Email';
  }
  return (
    configuration.url ||
    configuration.method ||
    configuration.to ||
    configuration.eventType ||
    configuration.event ||
    configuration.documentType ||
    meta?.description ||
    'Configured'
  );
}

function CustomAutomationNode({ id, data, selected }) {
  const { deleteElements } = useReactFlow();
  const { nodeType, label, configuration, executionStatus } = data;
  const meta = getNodeMetadata(nodeType);

  const category = meta?.category || 'logic';
  const categoryMeta = CATEGORY_METADATA[category] || CATEGORY_METADATA.logic;
  const IconComponent = meta?.icon || AlertCircle;
  const isTrigger = meta?.isTrigger || false;
  const shape = getFlowchartShapeForNode(nodeType, isTrigger);
  const shapeLabel = getFlowchartShapeLabel(shape);
  const ports = meta?.ports || { inputs: [], outputs: [{ id: 'default', label: 'Out' }] };

  const handleRemoveNode = (e) => {
    e.stopPropagation();
    deleteElements({ nodes: [{ id }] });
  };

  const renderRemoveButton = (positionClass = 'top-2 right-2') => (
    <button
      type="button"
      onClick={handleRemoveNode}
      title="Remove node"
      aria-label={`Remove ${label || meta?.label || id}`}
      className={`nodrag nopan absolute ${positionClass} z-30 w-6 h-6 rounded-full flex items-center justify-center bg-white/95 dark:bg-slate-800/95 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/70 shadow-xs transition-colors ${
        selected ? 'opacity-100' : 'opacity-70 group-hover:opacity-100'
      }`}
    >
      <Trash2 className="w-3 h-3" />
    </button>
  );

  // Status icon during test runs
  const renderStatusBadge = () => {
    if (!executionStatus) return null;
    switch (executionStatus) {
      case 'RUNNING':
        return (
          <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-600 bg-amber-500/10 px-1.5 py-0.5 rounded-full border border-amber-500/30 animate-pulse shrink-0">
            <Clock className="w-3 h-3 animate-spin" /> Running
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded-full border border-emerald-500/30 shrink-0">
            <CheckCircle2 className="w-3 h-3" /> Done
          </span>
        );
      case 'FAILED':
        return (
          <span className="flex items-center gap-1 text-[10px] font-semibold text-rose-600 bg-rose-500/10 px-1.5 py-0.5 rounded-full border border-rose-500/30 shrink-0">
            <XCircle className="w-3 h-3" /> Failed
          </span>
        );
      default:
        return null;
    }
  };

  /* ─────────────────────────────────────────────────────────────
     CLASSIC FLOWCHART NOTATION SYMBOLOGY:
     1. Terminator (Pill/Oval)  -> Start Triggers
     2. Decision Diamond (◇)    -> If / Else Branch
     3. Data Parallelogram (▱)  -> Set Variables
     4. Delay D-Shape           -> Delay / Wait
     5. Document (Wavy Bottom)  -> Send Email Notification
     6. Connector Hexagon       -> HTTP Request
     7. Process Rectangle       -> Nexmool ERP Actions
     ───────────────────────────────────────────────────────────── */

  // 1. TERMINATOR / START TRIGGER (Stadium / Pill Oval)
  if (shape === FLOWCHART_SHAPES.TERMINATOR) {
    return (
      <div
        data-flowchart-shape={shape}
        className={`group relative w-[280px] bg-white dark:bg-slate-900 border-2 rounded-full shadow-sm transition-colors duration-150 ${
          selected
            ? 'border-emerald-500 ring-2 ring-emerald-500/30 shadow-emerald-500/10'
            : 'border-emerald-400 dark:border-emerald-700 hover:border-emerald-500 hover:shadow-md'
        }`}
      >
        {renderRemoveButton('top-2.5 right-4')}
        <div className="px-6 py-3">
          <div className="flex items-center justify-between gap-2 mb-1.5 pr-6">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> {shapeLabel}
            </span>
            {renderStatusBadge()}
          </div>
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 shrink-0">
              <IconComponent className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                {label || meta?.label || id}
              </h4>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {configuration?.eventType || meta?.label || 'Workflow Entry Event'}
              </p>
            </div>
          </div>
        </div>

        <Handle
          type="source"
          position={Position.Bottom}
          id="default"
          className="!w-2.5 !h-2.5 !bg-emerald-500 !border-2 !border-white dark:!border-slate-900 hover:!scale-150 transition-colors !bottom-0 !left-1/2 !-translate-x-1/2 !translate-y-1/2 rounded-full z-10"
        />
      </div>
    );
  }

  // 2. DECISION DIAMOND (True Rhombus Outline with Straight Readable Inner Content)
  if (shape === FLOWCHART_SHAPES.DECISION) {
    return (
      <div
        data-flowchart-shape={shape}
        className={`group relative w-[280px] h-[148px] transition-colors duration-150 ${
          selected ? 'drop-shadow-md' : 'hover:drop-shadow-md'
        }`}
      >
        <FlowchartShapeBackdrop shape={shape} selected={selected} />
        {renderRemoveButton('top-1.5 right-12')}

        {/* Incoming Flowchart Target Handle (Top Diamond Tip) */}
        <Handle
          type="target"
          position={Position.Top}
          id="default"
          className="!w-2.5 !h-2.5 !bg-slate-500 dark:!bg-slate-400 !border-2 !border-white dark:!border-slate-900 hover:!scale-150 transition-colors !top-0 !left-1/2 !-translate-x-1/2 !-translate-y-1/2 rounded-full z-20"
        />

        {/* Straight, Centered, Un-rotated Diamond Text Content */}
        <div className="relative z-10 h-full flex flex-col items-center justify-center px-11 py-4 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-1 max-w-full">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-700 shrink-0">
              <Diamond className="w-2.5 h-2.5 fill-amber-500 text-amber-600" /> {shapeLabel}
            </span>
            {renderStatusBadge()}
          </div>

          <div className="flex items-center justify-center gap-1.5 max-w-full mb-1">
            <IconComponent className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
              {label || meta?.label || 'If / Else Branch'}
            </h4>
          </div>

          <div
            title={configuration?.expression || ''}
            className="w-full max-w-[178px] font-mono text-[10px] font-semibold px-2 py-1 rounded-md bg-amber-50/90 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800 text-amber-900 dark:text-amber-200 truncate"
          >
            {configuration?.expression ? `? ${configuration.expression}` : '? Condition'}
          </div>
        </div>

        {/* Left Diamond Tip Outlet: FALSE */}
        <div className="absolute -left-[68px] top-1/2 -translate-y-1/2 flex items-center pointer-events-none select-none z-20">
          <span className="px-1.5 py-0.5 text-[10px] font-extrabold uppercase rounded shadow-xs border bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800">
            ◀ FALSE
          </span>
        </div>
        <Handle
          type="source"
          position={Position.Left}
          id="false"
          className="!w-2.5 !h-2.5 !bg-rose-500 !border-2 !border-white dark:!border-slate-900 hover:!scale-150 transition-colors !left-0 !top-1/2 !-translate-y-1/2 !-translate-x-1/2 rounded-full z-20"
        />

        {/* Right Diamond Tip Outlet: TRUE */}
        <Handle
          type="source"
          position={Position.Right}
          id="true"
          className="!w-2.5 !h-2.5 !bg-emerald-500 !border-2 !border-white dark:!border-slate-900 hover:!scale-150 transition-colors !right-0 !top-1/2 !-translate-y-1/2 !translate-x-1/2 rounded-full z-20"
        />
        <div className="absolute -right-[62px] top-1/2 -translate-y-1/2 flex items-center pointer-events-none select-none z-20">
          <span className="px-1.5 py-0.5 text-[10px] font-extrabold uppercase rounded shadow-xs border bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800">
            TRUE ▶
          </span>
        </div>
      </div>
    );
  }

  // 3. DATA PARALLELOGRAM / DELAY D-SHAPE / DOCUMENT / CONNECTOR HEXAGON / PROCESS RECTANGLE
  const isSvgShape = shape !== FLOWCHART_SHAPES.PROCESS;
  const contentPaddingClass =
    shape === FLOWCHART_SHAPES.DATA
      ? 'px-7 py-3'
      : shape === FLOWCHART_SHAPES.DELAY
      ? 'pl-4 pr-10 py-3'
      : shape === FLOWCHART_SHAPES.DOCUMENT
      ? 'px-4 pt-3 pb-5'
      : shape === FLOWCHART_SHAPES.CONNECTOR
      ? 'px-6 py-3'
      : 'p-3';

  const summaryChipText = getSummaryChipText(nodeType, configuration, meta);

  const outletColorClass =
    shape === FLOWCHART_SHAPES.DATA
      ? '!bg-sky-500'
      : shape === FLOWCHART_SHAPES.DELAY
      ? '!bg-amber-500'
      : shape === FLOWCHART_SHAPES.DOCUMENT || shape === FLOWCHART_SHAPES.CONNECTOR
      ? '!bg-purple-500'
      : '!bg-indigo-500';

  const removeBtnPosition =
    shape === FLOWCHART_SHAPES.DELAY
      ? 'top-2 right-9'
      : shape === FLOWCHART_SHAPES.CONNECTOR
      ? 'top-2 right-6'
      : shape === FLOWCHART_SHAPES.DATA
      ? 'top-2 right-4'
      : 'top-2 right-2.5';

  return (
    <div
      data-flowchart-shape={shape}
      className={
        isSvgShape
          ? `group relative w-[280px] min-h-[118px] transition-colors duration-150 ${
              selected ? 'drop-shadow-md' : 'hover:drop-shadow-md'
            }`
          : `group relative w-[280px] bg-white dark:bg-slate-900 border-2 rounded-md shadow-sm transition-colors duration-150 ${
              selected
                ? 'border-indigo-500 ring-2 ring-indigo-500/30 shadow-indigo-500/10'
                : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 hover:shadow-md'
            }`
      }
    >
      {isSvgShape && <FlowchartShapeBackdrop shape={shape} selected={selected} />}
      {renderRemoveButton(removeBtnPosition)}

      {/* Incoming Flowchart Target Handle (Top) */}
      <Handle
        type="target"
        position={Position.Top}
        id="default"
        className="!w-2.5 !h-2.5 !bg-slate-400 dark:!bg-slate-500 !border-2 !border-white dark:!border-slate-900 hover:!scale-150 transition-colors !top-0 !left-1/2 !-translate-x-1/2 !-translate-y-1/2 rounded-full z-20"
      />

      <div className={`relative z-10 ${contentPaddingClass}`}>
        <div className="flex items-center justify-between gap-2 mb-2 pr-6">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider rounded-md border ${categoryMeta.badgeClass}`}>
            {shapeLabel} · {meta?.category || 'action'}
          </span>
          {renderStatusBadge()}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 shrink-0">
            <IconComponent className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
              {label || meta?.label || id}
            </h4>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate block">
              {meta?.label || nodeType}
            </span>
          </div>
        </div>

        {summaryChipText && (
          <div className="mt-2 text-[10px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-850 px-2 py-1 rounded border border-slate-200 dark:border-slate-800 font-mono truncate">
            {summaryChipText}
          </div>
        )}
      </div>

      {/* Outgoing Flowchart Source Handle (Centered Bottom) */}
      <Handle
        type="source"
        position={Position.Bottom}
        id={ports.outputs[0]?.id || 'default'}
        className={`!w-2.5 !h-2.5 ${outletColorClass} !border-2 !border-white dark:!border-slate-900 hover:!scale-150 transition-colors !bottom-0 !left-1/2 !-translate-x-1/2 !translate-y-1/2 rounded-full z-20`}
      />
    </div>
  );
}

export default memo(CustomAutomationNode);
