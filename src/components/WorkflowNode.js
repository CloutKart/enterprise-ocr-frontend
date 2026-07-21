import React from 'react';

const WorkflowNode = ({ icon: Icon, title, subtitle, status = 'default', isLast = false }) => {
  return (
    <div className="workflow-node-container">
      <div className={`workflow-node ${status}`}>
        <div className="node-icon-wrapper">
          {Icon && <Icon size={20} />}
        </div>
        <div className="node-content">
          <span className="node-title">{title}</span>
          <span className="node-subtitle">{subtitle}</span>
        </div>
      </div>
      {!isLast && <div className={`workflow-connector ${status}`}></div>}
    </div>
  );
};

export default WorkflowNode;
