import React, { useState, useEffect } from 'react';
import { SelfImprovementService, CodeAnalysis, PerformanceMetric } from '../services/SelfImprovementService';
import './SelfImprovementPanel.css';

interface SelfImprovementPanelProps {
  improvementService: SelfImprovementService;
  announceMessage: (message: string) => void;
}

const SelfImprovementPanel: React.FC<SelfImprovementPanelProps> = ({
  improvementService,
  announceMessage
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyses, setAnalyses] = useState<CodeAnalysis[]>([]);
  const [performanceMetrics, setPerformanceMetrics] = useState<PerformanceMetric[]>([]);
  const [improvementHistory, setImprovementHistory] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    // Cargar datos iniciales
    setPerformanceMetrics(improvementService.getPerformanceMetrics());
    setImprovementHistory(improvementService.getImprovementHistory());
  }, [improvementService]);

  const handleRunAnalysis = async () => {
    setIsAnalyzing(true);
    announceMessage('Iniciando análisis de auto-mejora...');
    
    try {
      const results = await improvementService.analyzeApplication();
      setAnalyses(results);
      setPerformanceMetrics(improvementService.getPerformanceMetrics());
      announceMessage(`Análisis completado. ${results.length} sugerencias encontradas.`);
    } catch (error) {
      announceMessage('Error durante el análisis de auto-mejora');
      console.error('Error en análisis:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApplyFix = async (analysisId: string) => {
    const analysis = analyses.find(a => a.id === analysisId);
    if (!analysis) return;

    announceMessage(`Aplicando corrección: ${analysis.title}`);
    
    const success = await improvementService.applyAutoFix(analysisId);
    
    if (success) {
      // Remover el análisis de la lista
      setAnalyses(prev => prev.filter(a => a.id !== analysisId));
      setImprovementHistory(improvementService.getImprovementHistory());
      announceMessage(`Corrección aplicada exitosamente: ${analysis.title}`);
    } else {
      announceMessage(`Error aplicando corrección: ${analysis.title}`);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return '#d73a49';
      case 'high': return '#f66a0a';
      case 'medium': return '#e36209';
      case 'low': return '#28a745';
      default: return '#586069';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'performance': return '⚡';
      case 'accessibility': return '♿';
      case 'code-quality': return '🔧';
      case 'security': return '🔒';
      case 'optimization': return '🚀';
      default: return '📋';
    }
  };

  const filteredAnalyses = selectedCategory === 'all' 
    ? analyses 
    : analyses.filter(a => a.type === selectedCategory);

  const getSuggestion = () => {
    const next = improvementService.suggestNextOptimization();
    return next;
  };

  if (!isExpanded) {
    return (
      <div className="self-improvement-panel-collapsed">
        <button
          onClick={() => setIsExpanded(true)}
          className="expand-panel-button"
          aria-label="Expandir panel de auto-mejora"
        >
          🤖 Auto-Mejora
          {analyses.length > 0 && (
            <span className="improvement-badge">{analyses.length}</span>
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="self-improvement-panel">
      <div className="panel-header">
        <h3>🤖 Sistema de Auto-Mejora</h3>
        <button
          onClick={() => setIsExpanded(false)}
          className="collapse-button"
          aria-label="Colapsar panel"
        >
          ✕
        </button>
      </div>

      <div className="panel-content">
        {/* Controles principales */}
        <div className="improvement-controls">
          <button
            onClick={handleRunAnalysis}
            disabled={isAnalyzing}
            className="analyze-button"
            aria-describedby="analyze-help"
          >
            {isAnalyzing ? '🔍 Analizando...' : '🔍 Analizar Aplicación'}
          </button>
          <div id="analyze-help" className="sr-only">
            Ejecuta un análisis completo de la aplicación para encontrar oportunidades de mejora
          </div>
        </div>

        {/* Métricas de rendimiento */}
        {performanceMetrics.length > 0 && (
          <div className="performance-metrics">
            <h4>📊 Métricas de Rendimiento</h4>
            <div className="metrics-grid">
              {performanceMetrics.map((metric, index) => (
                <div 
                  key={index} 
                  className={`metric-card ${metric.status}`}
                  role="status"
                  aria-label={`${metric.name}: ${metric.value} ${metric.unit}`}
                >
                  <div className="metric-name">{metric.name}</div>
                  <div className="metric-value">
                    {metric.value.toFixed(1)} {metric.unit}
                  </div>
                  <div className="metric-status">
                    {metric.status === 'good' ? '✅' : 
                     metric.status === 'warning' ? '⚠️' : '❌'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sugerencia inteligente */}
        {analyses.length > 0 && (
          <div className="smart-suggestion">
            <h4>💡 Sugerencia Inteligente</h4>
            {(() => {
              const suggestion = getSuggestion();
              return suggestion ? (
                <div className="suggestion-card">
                  <div className="suggestion-header">
                    <span className="suggestion-icon">{getTypeIcon(suggestion.type)}</span>
                    <span className="suggestion-title">{suggestion.title}</span>
                    <span className={`suggestion-severity ${suggestion.severity}`}>
                      {suggestion.severity.toUpperCase()}
                    </span>
                  </div>
                  <p className="suggestion-description">{suggestion.description}</p>
                  {suggestion.autoFixable && (
                    <button
                      onClick={() => handleApplyFix(suggestion.id)}
                      className="apply-suggestion-button"
                    >
                      🚀 Aplicar Automáticamente
                    </button>
                  )}
                </div>
              ) : (
                <p>¡Excelente! No hay sugerencias críticas pendientes.</p>
              );
            })()}
          </div>
        )}

        {/* Filtros de análisis */}
        {analyses.length > 0 && (
          <div className="analysis-filters">
            <h4>🔍 Análisis Encontrados ({analyses.length})</h4>
            <div className="filter-tabs">
              <button
                onClick={() => setSelectedCategory('all')}
                className={selectedCategory === 'all' ? 'active' : ''}
              >
                Todos ({analyses.length})
              </button>
              {['performance', 'accessibility', 'code-quality', 'security', 'optimization'].map(type => {
                const count = analyses.filter(a => a.type === type).length;
                return count > 0 ? (
                  <button
                    key={type}
                    onClick={() => setSelectedCategory(type)}
                    className={selectedCategory === type ? 'active' : ''}
                  >
                    {getTypeIcon(type)} {type} ({count})
                  </button>
                ) : null;
              })}
            </div>
          </div>
        )}

        {/* Lista de análisis */}
        {filteredAnalyses.length > 0 && (
          <div className="analysis-list">
            {filteredAnalyses.map((analysis) => (
              <div key={analysis.id} className="analysis-card">
                <div className="analysis-header">
                  <span className="analysis-icon">{getTypeIcon(analysis.type)}</span>
                  <span className="analysis-title">{analysis.title}</span>
                  <span className={`analysis-severity ${analysis.severity}`}>
                    {analysis.severity.toUpperCase()}
                  </span>
                </div>
                
                <p className="analysis-description">{analysis.description}</p>
                
                <div className="analysis-details">
                  <div className="analysis-file">
                    📁 {analysis.file}
                    {analysis.line && <span className="line-number">:{analysis.line}</span>}
                  </div>
                </div>
                
                <div className="analysis-suggestion">
                  <strong>💡 Sugerencia:</strong> {analysis.suggestion}
                </div>
                
                <div className="analysis-actions">
                  {analysis.autoFixable ? (
                    <button
                      onClick={() => handleApplyFix(analysis.id)}
                      className="auto-fix-button"
                    >
                      🔧 Corregir Automáticamente
                    </button>
                  ) : (
                    <span className="manual-fix-note">
                      ⚠️ Requiere corrección manual
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Historial de mejoras */}
        {improvementHistory.length > 0 && (
          <div className="improvement-history">
            <h4>📜 Historial de Mejoras</h4>
            <div className="history-list">
              {improvementHistory.slice(-5).reverse().map((item, index) => (
                <div key={index} className="history-item">
                  ✅ {item}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Estado vacío */}
        {analyses.length === 0 && !isAnalyzing && (
          <div className="empty-state">
            <div className="empty-icon">🎯</div>
            <h4>¡Listo para Auto-Mejora!</h4>
            <p>Haz clic en "Analizar Aplicación" para encontrar oportunidades de optimización.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SelfImprovementPanel;