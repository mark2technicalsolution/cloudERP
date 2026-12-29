import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  FLOWCHART_SHAPES,
  getFlowchartShapeForNode,
  getFlowchartShapeLabel,
} from '../utils/flowchartShapes.js';
import { NODE_TYPES } from '../constants/nodeTypes.js';

describe('Classic Flowchart Node Shapes Mapping Test Suite', () => {
  it('1. Maps all start triggers to Terminator pill/oval shape', () => {
    assert.equal(getFlowchartShapeForNode(NODE_TYPES.TRIGGER_MANUAL, true), FLOWCHART_SHAPES.TERMINATOR);
    assert.equal(getFlowchartShapeForNode(NODE_TYPES.TRIGGER_WEBHOOK, true), FLOWCHART_SHAPES.TERMINATOR);
    assert.equal(getFlowchartShapeForNode(NODE_TYPES.TRIGGER_SCHEDULE, true), FLOWCHART_SHAPES.TERMINATOR);
    assert.equal(getFlowchartShapeForNode(NODE_TYPES.TRIGGER_EVENT, false), FLOWCHART_SHAPES.TERMINATOR);
    assert.equal(getFlowchartShapeLabel(FLOWCHART_SHAPES.TERMINATOR), 'START TRIGGER');
  });

  it('2. Maps If / Else Branch to Decision Diamond shape', () => {
    assert.equal(getFlowchartShapeForNode(NODE_TYPES.CONDITION_IF), FLOWCHART_SHAPES.DECISION);
    assert.equal(getFlowchartShapeLabel(FLOWCHART_SHAPES.DECISION), 'DECISION');
  });

  it('3. Maps Set Variables to Data Parallelogram and Delay to D-Shape', () => {
    assert.equal(getFlowchartShapeForNode(NODE_TYPES.TRANSFORM_SET), FLOWCHART_SHAPES.DATA);
    assert.equal(getFlowchartShapeLabel(FLOWCHART_SHAPES.DATA), 'DATA');

    assert.equal(getFlowchartShapeForNode(NODE_TYPES.FLOW_DELAY), FLOWCHART_SHAPES.DELAY);
    assert.equal(getFlowchartShapeLabel(FLOWCHART_SHAPES.DELAY), 'DELAY');
  });

  it('4. Maps Email and HTTP Connectors to Document and Connector shapes', () => {
    assert.equal(getFlowchartShapeForNode(NODE_TYPES.COMMUNICATION_EMAIL), FLOWCHART_SHAPES.DOCUMENT);
    assert.equal(getFlowchartShapeLabel(FLOWCHART_SHAPES.DOCUMENT), 'DOCUMENT');

    assert.equal(getFlowchartShapeForNode(NODE_TYPES.HTTP_REQUEST), FLOWCHART_SHAPES.CONNECTOR);
    assert.equal(getFlowchartShapeLabel(FLOWCHART_SHAPES.CONNECTOR), 'CONNECTOR');
  });

  it('5. Maps all Nexmool ERP Actions to crisp Process Rectangle shape', () => {
    assert.equal(getFlowchartShapeForNode(NODE_TYPES.ERP_CRM_LEAD), FLOWCHART_SHAPES.PROCESS);
    assert.equal(getFlowchartShapeForNode(NODE_TYPES.ERP_INVENTORY_STOCK), FLOWCHART_SHAPES.PROCESS);
    assert.equal(getFlowchartShapeForNode(NODE_TYPES.ERP_MANUFACTURING_ORDER), FLOWCHART_SHAPES.PROCESS);
    assert.equal(getFlowchartShapeForNode(NODE_TYPES.ERP_APPROVAL_SUBMIT), FLOWCHART_SHAPES.PROCESS);
    assert.equal(getFlowchartShapeForNode(NODE_TYPES.ERP_ACCOUNT_INVOICE_CREATE), FLOWCHART_SHAPES.PROCESS);
    assert.equal(getFlowchartShapeLabel(FLOWCHART_SHAPES.PROCESS), 'PROCESS');
  });
});
