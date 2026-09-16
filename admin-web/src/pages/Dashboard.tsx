import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import {
  DashboardResponse,
  MetricCardData,
  ChartPoint,
  TopItem,
  SystemHealthData,
  HealthAlert,
  SystemErrorLog,
  ComponentHealth
} from '../types';
import {
  TrendingUp,
  TrendingDown,
  Users,
  DollarSign,
  Activity,
  Sparkles,
  RefreshCw,
  Info,
  Calendar,
  Layers,
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Terminal,
  Filter,
  Radio,
  Server,
  Database,
  Bell,
  CreditCard,
  Smartphone,
  ChevronRight,
  X
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend
} from 'recharts';

export const Dashboard: React.FC = () => {
  const { currentAppId } = useAuth();
  const { showToast } = useToast();
  const [preset, setPreset] = useState<string>('executive');
  const [period, setPeriod] = useState<string>('30d');
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // System Health Monitoring & Error Logs State
  const [healthData, setHealthData] = useState<SystemHealthData | null>(null);
  const [healthLoading, setHealthLoading] = useState<boolean>(true);
  const [activeHealthTab, setActiveHealthTab] = useState<'alerts' | 'errors' | 'providers'>('alerts');
  const [selectedErrorLog, setSelectedErrorLog] = useState<SystemErrorLog | null>(null);
  const [errorLevelFilter, setErrorLevelFilter] = useState<'ALL' | 'ERROR' | 'WARN'>('ALL');
  const [isSimulatingError, setIsSimulatingError] = useState<boolean>(false);

  const handleSimulateCriticalError = async () => {
    setIsSimulatingError(true);
    try {
      const res = await api.post<any>('/admin/health/simulate-critical-error', {
        source: 'Firebase Cloud Messaging Gateway',
        message: 'Simulação Crítica: Erro 503 Service Unavailable no cluster FCM. Envio de notificações push bloqueado.',
        level: 'CRITICAL',
        details: {
          simulated: true,
          provider: 'push_fcm',
          error_code: 'FCM_CLUSTER_503_UNAVAILABLE',
          timestamp: new Date().toISOString()
        }
      });

      if (res.success) {
        // Trigger live check for toast
        window.dispatchEvent(new CustomEvent('system-health:check-now'));
        fetchHealth();
      }
    } catch (err: any) {
      showToast({
        title: 'Erro na Simulação',
        message: err.message || 'Falha ao registrar simulação',
        type: 'error'
      });
    } finally {
      setIsSimulatingError(false);
    }
  };

  const fetchDashboard = async () => {
    setLoading(true);
    const res = await api.get<DashboardResponse>('/admin/dashboard/metrics', {
      preset,
      period,
      app_id: currentAppId,
    });
    if (res.success && res.data) {
      setData(res.data);
    }
    setLoading(false);
  };

  const fetchHealth = async () => {
    setHealthLoading(true);
    try {
      const res = await api.get<SystemHealthData>('/admin/health');
      if (res.success && res.data) {
        setHealthData(res.data);
      }
    } catch (err) {
      console.error('Falha ao obter status de saúde do sistema:', err);
    } finally {
      setHealthLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [preset, period, currentAppId]);

  useEffect(() => {
    fetchHealth();
  }, []);

  // Compute normalized health alerts
  const alertsList: HealthAlert[] = healthData?.health_alerts && healthData.health_alerts.length > 0
    ? healthData.health_alerts
    : (healthData?.components || [])
        .filter((c) => c.status !== 'healthy')
        .map((c) => ({
          id: `alert-${c.name}`,
          component: c.display_name,
          severity: c.status === 'unavailable' || c.criticality === 'CRÍTICO' ? 'critical' : 'warning',
          title: c.status === 'unavailable' ? `Serviço Indisponível: ${c.display_name}` : `Atenção: ${c.display_name}`,
          message: c.message,
          recommendation: c.recommendation,
          created_at: c.last_check_at || new Date().toISOString()
        }));

  // Compute normalized error logs
  const errorsList: SystemErrorLog[] = healthData?.error_logs || [];

  const filteredErrors = errorsList.filter((log) => {
    if (errorLevelFilter === 'ALL') return true;
    if (errorLevelFilter === 'ERROR') return log.level === 'ERROR' || log.level === 'CRITICAL';
    if (errorLevelFilter === 'WARN') return log.level === 'WARN';
    return true;
  });

  const criticalAlertsCount = alertsList.filter((a) => a.severity === 'critical').length;
  const warningAlertsCount = alertsList.filter((a) => a.severity === 'warning').length;

  return (
    <div className="space-y-8">
      {/* Top Controls Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        {/* Presets */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 md:pb-0">
          {[
            { id: 'executive', label: 'Executivo' },
            { id: 'product', label: 'Produto & Engajamento' },
            { id: 'monetization', label: 'Monetização & MRR' },
            { id: 'operations', label: 'Operações & Sistema' },
          ].map((p) => (
            <button
              key={p.id}
              onClick={() => setPreset(p.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                preset === p.id
                  ? 'bg-brand-500 text-slate-950 shadow-md shadow-brand-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Period & Refresh */}
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-800 rounded-xl p-1 border border-slate-700/60 text-xs">
            {['7d', '30d', '90d'].map((per) => (
              <button
                key={per}
                onClick={() => setPeriod(per)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                  period === per ? 'bg-slate-900 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {per.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            onClick={fetchDashboard}
            disabled={loading}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700/60 transition-colors disabled:opacity-50"
            title="Atualizar dados"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-slate-900/80 border border-slate-800/80 rounded-2xl p-5 h-32 animate-pulse flex flex-col justify-between"
            >
              <div className="h-4 bg-slate-800 rounded w-2/3" />
              <div className="h-8 bg-slate-800 rounded w-1/2" />
              <div className="h-3 bg-slate-800 rounded w-1/3" />
            </div>
          ))}
        </div>
      ) : data?.cards && data.cards.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.cards.map((card) => {
            return (
              <div
                key={card.id}
                className="bg-slate-900/80 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-medium text-slate-400 tracking-wide truncate">
                    {card.title}
                  </span>
                  {card.change_pct !== undefined && (
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        card.change_direction === 'up'
                          ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/50'
                          : card.change_direction === 'down'
                          ? 'bg-red-950/60 text-red-400 border border-red-800/50'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {card.change_direction === 'up' && <TrendingUp className="w-3 h-3" />}
                      {card.change_direction === 'down' && <TrendingDown className="w-3 h-3" />}
                      {card.change_pct > 0 ? `+${card.change_pct}%` : `${card.change_pct}%`}
                    </span>
                  )}
                </div>

                <div className="my-2">
                  <div className="text-2xl font-extrabold text-white tracking-tight">
                    {card.value ?? 'Sem dados'}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-800/60">
                  <span className="capitalize">{card.category || 'Métrica'}</span>
                  {card.tooltip && (
                    <span className="text-[10px] text-slate-400 truncate max-w-[150px]" title={card.tooltip}>
                      {card.tooltip}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-8 text-center bg-slate-900/80 border border-slate-800 rounded-2xl text-xs text-slate-400">
          Sem dados disponíveis para esta categoria no momento.
        </div>
      )}

      {/* System Health Monitoring & Recent Errors Summary Card */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden backdrop-blur-md space-y-6">
        {/* Card Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
          <div className="flex items-start sm:items-center gap-3.5">
            <div
              className={`p-3 rounded-2xl border shrink-0 ${
                healthData?.overall_status === 'healthy'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : healthData?.overall_status === 'degraded'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
              }`}
            >
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-base font-bold text-white tracking-tight">
                  Saúde do Sistema & Alertas Operacionais
                </h3>
                {healthLoading ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-slate-800 text-slate-400 border border-slate-700">
                    <RefreshCw className="w-3 h-3 animate-spin text-brand-400" />
                    Consultando monitoramento...
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase border ${
                      healthData?.overall_status === 'healthy'
                        ? 'bg-emerald-950/60 border-emerald-800/70 text-emerald-300'
                        : healthData?.overall_status === 'degraded'
                        ? 'bg-amber-950/60 border-amber-800/70 text-amber-300'
                        : 'bg-rose-950/60 border-rose-800/70 text-rose-300'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        healthData?.overall_status === 'healthy'
                          ? 'bg-emerald-400 animate-pulse'
                          : healthData?.overall_status === 'degraded'
                          ? 'bg-amber-400 animate-pulse'
                          : 'bg-rose-400 animate-ping'
                      }`}
                    />
                    {healthData?.overall_status === 'healthy'
                      ? 'SISTEMA SAUDÁVEL'
                      : healthData?.overall_status === 'degraded'
                      ? 'DEGRADADO / ATENÇÃO'
                      : healthData?.overall_status
                      ? 'INSTÁVEL / ERRO'
                      : 'NÃO MONITORADO'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Diagnóstico de telemetria dos 7 provedores principais, incidentes de infraestrutura e logs de erro recentes
              </p>
            </div>
          </div>

          {/* Quick Actions & Timestamps */}
          <div className="flex items-center gap-2.5 self-end lg:self-center flex-wrap">
            {healthData?.checked_at && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-400 bg-slate-950/60 px-3 py-1.5 rounded-xl border border-slate-800">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                {new Date(healthData.checked_at).toLocaleTimeString('pt-BR')}
              </span>
            )}

            <button
              onClick={fetchHealth}
              disabled={healthLoading}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700/60 transition-colors disabled:opacity-50"
              title="Recarregar saúde e logs do sistema"
            >
              <RefreshCw className={`w-4 h-4 ${healthLoading ? 'animate-spin text-brand-400' : ''}`} />
            </button>

            <button
              onClick={handleSimulateCriticalError}
              disabled={isSimulatingError}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-950/70 hover:bg-rose-900/80 text-rose-200 border border-rose-800/80 transition-all disabled:opacity-50 active:scale-95"
              title="Simular um erro crítico no backend e verificar o disparo imediato do alerta Toast com som"
            >
              <ShieldAlert className={`w-3.5 h-3.5 text-rose-400 ${isSimulatingError ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{isSimulatingError ? 'Simulando...' : 'Simular Erro Crítico'}</span>
              <span className="sm:hidden">Simular</span>
            </button>

            <Link
              to="/system-health"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
            >
              <span>Ver Diagnóstico Completo</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </Link>
          </div>
        </div>

        {/* Card Sub-Navigation Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-800/60">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setActiveHealthTab('alerts')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${
                activeHealthTab === 'alerts'
                  ? 'bg-brand-500/20 text-brand-300 border border-brand-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Alertas de Saúde</span>
              <span
                className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  criticalAlertsCount > 0
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    : warningAlertsCount > 0
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {alertsList.length}
              </span>
            </button>

            <button
              onClick={() => setActiveHealthTab('errors')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${
                activeHealthTab === 'errors'
                  ? 'bg-brand-500/20 text-brand-300 border border-brand-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Logs de Erro Recentes</span>
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300">
                {errorsList.length}
              </span>
            </button>

            <button
              onClick={() => setActiveHealthTab('providers')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${
                activeHealthTab === 'providers'
                  ? 'bg-brand-500/20 text-brand-300 border border-brand-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Server className="w-3.5 h-3.5" />
              <span>Status dos Provedores</span>
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400">
                {healthData?.components?.length || 0}
              </span>
            </button>
          </div>

          {/* Error Level Filter when in 'errors' tab */}
          {activeHealthTab === 'errors' && (
            <div className="flex items-center gap-1.5 self-start sm:self-auto">
              <span className="text-[11px] text-slate-400 flex items-center gap-1 mr-1">
                <Filter className="w-3 h-3 text-slate-500" />
                Filtrar:
              </span>
              {(['ALL', 'ERROR', 'WARN'] as const).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setErrorLevelFilter(lvl)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold tracking-wider uppercase transition-colors ${
                    errorLevelFilter === lvl
                      ? 'bg-slate-800 text-brand-300 border border-brand-500/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  {lvl === 'ALL' ? 'Todos' : lvl === 'ERROR' ? 'Erros' : 'Avisos'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Tab 1: Health Alerts Content */}
        {activeHealthTab === 'alerts' && (
          <div className="space-y-3">
            {healthLoading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="h-20 bg-slate-950/40 border border-slate-800/60 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : alertsList.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {alertsList.map((alert) => {
                  const isCritical = alert.severity === 'critical';
                  return (
                    <div
                      key={alert.id}
                      className={`p-4 rounded-2xl border transition-all ${
                        isCritical
                          ? 'bg-rose-950/20 border-rose-900/50 text-rose-200'
                          : 'bg-amber-950/20 border-amber-900/50 text-amber-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-1.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                              isCritical
                                ? 'bg-rose-900/60 text-rose-300 border border-rose-700/60'
                                : 'bg-amber-900/60 text-amber-300 border border-amber-700/60'
                            }`}
                          >
                            {isCritical ? 'CRÍTICO' : 'ALERTA'}
                          </span>
                          <span className="text-xs font-semibold text-slate-300">
                            {alert.component}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap">
                          {new Date(alert.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-white mb-1">
                        {alert.title}
                      </h4>
                      <p className="text-xs text-slate-300 leading-relaxed mb-2.5">
                        {alert.message}
                      </p>

                      {alert.recommendation && (
                        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2.5 text-[11px] text-slate-300 flex items-start gap-2">
                          <Info className="w-3.5 h-3.5 text-brand-400 shrink-0 mt-0.5" />
                          <span>
                            <strong className="text-slate-200">Recomendação:</strong> {alert.recommendation}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 rounded-2xl bg-emerald-950/20 border border-emerald-800/40 text-center space-y-2">
                <div className="inline-flex p-3 rounded-2xl bg-emerald-500/10 text-emerald-400 mb-1">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-sm font-bold text-emerald-300">
                  Nenhum Alerta Operacional Ativo
                </h4>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Todos os subsistemas monitorados (Banco de Dados, Push FCM, Google Play Billing, AdMob e APIs) estão operando dentro dos parâmetros ideais de conformidade.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: System Error Logs Content */}
        {activeHealthTab === 'errors' && (
          <div className="space-y-2.5">
            {healthLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 bg-slate-950/40 border border-slate-800/60 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : filteredErrors.length > 0 ? (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {filteredErrors.map((log) => {
                  const isErr = log.level === 'ERROR' || log.level === 'CRITICAL';
                  return (
                    <div
                      key={log.id}
                      onClick={() => setSelectedErrorLog(log)}
                      className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-950/60 hover:bg-slate-950 border border-slate-800/80 hover:border-slate-700 rounded-xl cursor-pointer transition-all"
                    >
                      <div className="flex items-start sm:items-center gap-3 overflow-hidden">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 ${
                            isErr
                              ? 'bg-rose-950/80 text-rose-400 border border-rose-800/60'
                              : 'bg-amber-950/80 text-amber-400 border border-amber-800/60'
                          }`}
                        >
                          [{log.level}]
                        </span>
                        <span className="text-xs font-semibold text-slate-300 shrink-0 font-mono">
                          {log.source}:
                        </span>
                        <span className="text-xs text-slate-300 truncate font-mono">
                          {log.message}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <span className="text-[10px] font-mono text-slate-500">
                          {new Date(log.timestamp).toLocaleTimeString('pt-BR')}
                        </span>
                        <span className="text-[11px] font-medium text-brand-400 group-hover:text-brand-300 inline-flex items-center gap-0.5">
                          Detalhes
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 rounded-2xl bg-slate-950/40 border border-slate-800 text-center space-y-2">
                <div className="inline-flex p-3 rounded-2xl bg-slate-800/60 text-slate-400 mb-1">
                  <Terminal className="w-7 h-7" />
                </div>
                <h4 className="text-sm font-bold text-slate-300">
                  Nenhum Erro no Buffer Recente
                </h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Nenhuma exceção ou falha operacional foi registrada na telemetria durante o ciclo de inspeção atual.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Providers Matrix Content */}
        {activeHealthTab === 'providers' && (
          <div>
            {healthLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-24 bg-slate-950/40 border border-slate-800/60 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {(healthData?.components || []).map((cmp) => {
                  const isHealthy = cmp.status === 'healthy';
                  const isDegraded = cmp.status === 'degraded';
                  return (
                    <div
                      key={cmp.name}
                      className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-3.5 flex flex-col justify-between hover:border-slate-700 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-semibold text-white truncate">
                          {cmp.display_name}
                        </span>
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isHealthy
                              ? 'bg-emerald-400'
                              : isDegraded
                              ? 'bg-amber-400'
                              : 'bg-rose-400'
                          }`}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            isHealthy
                              ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/50'
                              : isDegraded
                              ? 'bg-amber-950/60 text-amber-400 border border-amber-800/50'
                              : 'bg-rose-950/60 text-rose-400 border border-rose-800/50'
                          }`}
                        >
                          {cmp.status === 'healthy'
                            ? 'OPERACIONAL'
                            : cmp.status === 'degraded'
                            ? 'DEGRADADO'
                            : 'CONFIGURAR'}
                        </span>
                        {cmp.response_time_ms !== undefined && cmp.response_time_ms !== null && (
                          <span className="font-mono text-[10px] text-slate-400">
                            {cmp.response_time_ms}ms
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Error Log Inspection Modal */}
      {selectedErrorLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <span
                  className={`px-2.5 py-0.5 rounded text-xs font-mono font-bold ${
                    selectedErrorLog.level === 'WARN'
                      ? 'bg-amber-950 text-amber-400 border border-amber-800'
                      : 'bg-rose-950 text-rose-400 border border-rose-800'
                  }`}
                >
                  [{selectedErrorLog.level}]
                </span>
                <h4 className="text-sm font-bold text-white">
                  Detalhes do Registro de Erro
                </h4>
              </div>
              <button
                onClick={() => setSelectedErrorLog(null)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-950/60 p-3 rounded-xl border border-slate-800 font-mono text-[11px]">
                <div>
                  <span className="text-slate-500 block">ID do Registro:</span>
                  <span className="text-slate-200">{selectedErrorLog.id}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Fonte / Subsistema:</span>
                  <span className="text-slate-200">{selectedErrorLog.source}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 block">Timestamp do Evento:</span>
                  <span className="text-slate-200">
                    {new Date(selectedErrorLog.timestamp).toLocaleString('pt-BR')}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-slate-400 font-medium block mb-1">Mensagem de Erro:</span>
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-rose-300 text-xs leading-relaxed break-words">
                  {selectedErrorLog.message}
                </div>
              </div>

              {selectedErrorLog.details && Object.keys(selectedErrorLog.details).length > 0 && (
                <div>
                  <span className="text-slate-400 font-medium block mb-1">Metadados Técnicos Sanitizados:</span>
                  <pre className="p-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-slate-300 text-[11px] overflow-x-auto max-h-40">
                    {JSON.stringify(selectedErrorLog.details, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedErrorLog(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Timeseries Chart */}
      <div className="bg-slate-900/80 border border-slate-800/80 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">
              Evolução Temporal ({period.toUpperCase()})
            </h3>
            <p className="text-xs text-slate-400">
              Tendência de engajamento, visualizações e faturamento diário
            </p>
          </div>
        </div>

        <div className="h-72 w-full">
          {data?.timeseries && data.timeseries.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.timeseries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="dauGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c29337" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#c29337" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Area
                  type="monotone"
                  dataKey="values.dau"
                  name="Usuários Ativos (DAU)"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#dauGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="values.daily_verse_views"
                  name="Leituras Versículo do Dia"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={0.1}
                  fill="#10b981"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              Sem dados de série temporal encontrados para este período.
            </div>
          )}
        </div>
      </div>

      {/* Breakdowns & Funnels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Themes */}
        <div className="bg-slate-900/80 border border-slate-800/80 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm font-bold text-white">Temas Mais Lidos</h4>
            <Sparkles className="w-4 h-4 text-brand-400" />
          </div>
          <div className="space-y-3">
            {data?.top_themes && data.top_themes.length > 0 ? (
              data.top_themes.map((theme, idx) => (
                <div key={theme.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-300">
                      {idx + 1}. {theme.name}
                    </span>
                    <span className="text-slate-400">{theme.percentage}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5">
                    <div
                      className="bg-brand-500 h-1.5 rounded-full"
                      style={{ width: `${theme.percentage}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <div className="py-6 text-center text-xs text-slate-500">
                Sem dados de temas para este período.
              </div>
            )}
          </div>
        </div>

        {/* Emotions Breakdown */}
        <div className="bg-slate-900/80 border border-slate-800/80 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-bold text-white">Emoções Espirituais</h4>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="p-2 mb-3 bg-slate-950/60 rounded-lg border border-slate-800 text-[10px] text-slate-400">
            🔒 Dados puramente agregados. Nunca utilizados para perfilamento de anúncios.
          </div>
          <div className="space-y-3">
            {data?.aggregated_emotions && data.aggregated_emotions.length > 0 ? (
              data.aggregated_emotions.map((emo) => (
                <div key={emo.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-300">{emo.name}</span>
                    <span className="text-slate-400">{emo.percentage}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5">
                    <div
                      className="bg-emerald-500 h-1.5 rounded-full"
                      style={{ width: `${emo.percentage}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <div className="py-6 text-center text-xs text-slate-500">
                Sem dados de emoções para este período.
              </div>
            )}
          </div>
        </div>

        {/* Conversion Funnel */}
        <div className="bg-slate-900/80 border border-slate-800/80 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm font-bold text-white">Funil de Conversão</h4>
            <DollarSign className="w-4 h-4 text-brand-400" />
          </div>
          <div className="space-y-4">
            {data?.conversion_funnel && data.conversion_funnel.length > 0 ? (
              data.conversion_funnel.map((step) => (
                <div key={step.name} className="relative bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-200">{step.name}</span>
                    <span className="font-bold text-brand-400">{step.count.toLocaleString()}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    Taxa de Retenção do Passo: {step.percentage}%
                  </div>
                </div>
              ))
            ) : (
              <div className="py-6 text-center text-xs text-slate-500">
                Sem dados de conversão registrados.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
