import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  BannerItem,
  BannerCreatePayload,
  BannerPlacement,
  BannerTargetAudience,
  BannerActionType
} from '../types';
import {
  Flag,
  Plus,
  Search,
  Filter,
  Eye,
  MousePointerClick,
  TrendingUp,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sparkles,
  ExternalLink,
  Trash2,
  Edit3,
  Layers,
  Users,
  Target,
  Image as ImageIcon,
  Check,
  X,
  RefreshCw
} from 'lucide-react';

const PLACEMENTS: { id: BannerPlacement; label: string; description: string }[] = [
  { id: 'home_top', label: 'Home - Topo', description: 'Acima do versículo do dia' },
  { id: 'home_middle', label: 'Home - Meio', description: 'Entre os devocionais e reflexões' },
  { id: 'home_bottom', label: 'Home - Rodapé', description: 'Parte inferior da tela principal' },
  { id: 'reading_screen', label: 'Tela de Leitura', description: 'Visualizador de capítulos da Bíblia' },
  { id: 'daily_verse', label: 'Versículo do Dia', description: 'Rodapé do card de meditação diária' },
  { id: 'modal_announcement', label: 'Modal / Pop-up', description: 'Aviso pop-up ao abrir o app' },
  { id: 'profile_screen', label: 'Perfil / Minha Conta', description: 'Área de configurações e conta' },
  { id: 'custom', label: 'Posicionamento Personalizado', description: 'Identificador dinâmico customizado' },
];

const AUDIENCES: { id: BannerTargetAudience; label: string; color: string }[] = [
  { id: 'all', label: 'Todos os Usuários', color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' },
  { id: 'free_only', label: 'Apenas Free (Não Pagantes)', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  { id: 'premium_only', label: 'Apenas Assinantes Premium', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  { id: 'anonymous_only', label: 'Apenas Não Logados', color: 'bg-purple-500/10 text-purple-400 border-purple-500/20' },
  { id: 'registered_only', label: 'Apenas Cadastrados', color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' },
];

const ACTION_TYPES: { id: BannerActionType; label: string }[] = [
  { id: 'open_url', label: 'Abrir Link Externo (Web/Browser)' },
  { id: 'internal_route', label: 'Navegação Interna no App (Ex: /premium)' },
  { id: 'show_modal', label: 'Exibir Modal Informativo no App' },
  { id: 'dismiss', label: 'Apenas Notificação / Fechar ao Clicar' },
  { id: 'copy_text', label: 'Copiar Texto / Cupom Promocional' },
];

export const Banners: React.FC = () => {
  const { currentAppId, hasPermission } = useAuth();
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlacement, setSelectedPlacement] = useState<string>('all');
  const [selectedAudience, setSelectedAudience] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<BannerItem | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState<BannerCreatePayload>({
    app_id: currentAppId || 'verse_daily',
    title: '',
    subtitle: '',
    description: '',
    image_url: '',
    badge_text: '',
    placement: 'home_top',
    target_audience: 'all',
    action_type: 'open_url',
    action_url: '',
    action_label: 'Saiba Mais',
    secondary_action_label: '',
    priority: 10,
    is_active: true,
    starts_at: null,
    expires_at: null,
    dismissible: true,
    bg_color: '#1E293B',
    text_color: '#FFFFFF',
    max_impressions: null,
  });

  const fetchBanners = async () => {
    setLoading(true);
    const res = await api.get<{ data: BannerItem[]; total: number }>('/admin/banners', {
      app_id: currentAppId,
      limit: 100,
    });
    if (res.success && res.data) {
      setBanners(res.data.data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchBanners();
  }, [currentAppId]);

  const handleOpenCreate = () => {
    setEditingBanner(null);
    setFormData({
      app_id: currentAppId || 'verse_daily',
      title: '',
      subtitle: '',
      description: '',
      image_url: '',
      badge_text: 'NOVO',
      placement: 'home_top',
      target_audience: 'all',
      action_type: 'open_url',
      action_url: 'https://',
      action_label: 'Saiba Mais',
      secondary_action_label: '',
      priority: 50,
      is_active: true,
      starts_at: null,
      expires_at: null,
      dismissible: true,
      bg_color: '#1E293B',
      text_color: '#FFFFFF',
      max_impressions: null,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (banner: BannerItem) => {
    setEditingBanner(banner);
    setFormData({
      app_id: banner.app_id,
      title: banner.title,
      subtitle: banner.subtitle || '',
      description: banner.description || '',
      image_url: banner.image_url || '',
      badge_text: banner.badge_text || '',
      placement: banner.placement,
      target_audience: banner.target_audience,
      action_type: banner.action_type,
      action_url: banner.action_url || '',
      action_label: banner.action_label || 'Saiba Mais',
      secondary_action_label: banner.secondary_action_label || '',
      priority: banner.priority,
      is_active: banner.is_active,
      starts_at: banner.starts_at ? banner.starts_at.slice(0, 16) : null,
      expires_at: banner.expires_at ? banner.expires_at.slice(0, 16) : null,
      dismissible: banner.dismissible,
      bg_color: banner.bg_color || '#1E293B',
      text_color: banner.text_color || '#FFFFFF',
      max_impressions: banner.max_impressions || null,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleToggleActive = async (banner: BannerItem) => {
    setTogglingId(banner.id);
    const res = await api.patch<{ is_active: boolean }>(`/admin/banners/${banner.id}/toggle`);
    if (res.success && res.data) {
      setBanners((prev) =>
        prev.map((b) => (b.id === banner.id ? { ...b, is_active: res.data.is_active } : b))
      );
    }
    setTogglingId(null);
  };

  const handleDelete = async (bannerId: string) => {
    if (!window.confirm('Tem certeza de que deseja remover este banner permanentemente?')) return;
    const res = await api.delete(`/admin/banners/${bannerId}`);
    if (res.success) {
      setBanners((prev) => prev.filter((b) => b.id !== bannerId));
    }
  };

  const handleSubmitModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setFormError('O título do banner é obrigatório.');
      return;
    }

    setModalLoading(true);
    setFormError(null);

    const payload = {
      ...formData,
      app_id: currentAppId || formData.app_id,
      starts_at: formData.starts_at ? new Date(formData.starts_at).toISOString() : null,
      expires_at: formData.expires_at ? new Date(formData.expires_at).toISOString() : null,
      priority: Number(formData.priority) || 10,
      max_impressions: formData.max_impressions ? Number(formData.max_impressions) : null,
    };

    if (editingBanner) {
      const res = await api.put(`/admin/banners/${editingBanner.id}`, payload);
      if (res.success) {
        setIsModalOpen(false);
        fetchBanners();
      } else {
        setFormError(res.error?.message || 'Erro ao atualizar banner');
      }
    } else {
      const res = await api.post('/admin/banners', payload);
      if (res.success) {
        setIsModalOpen(false);
        fetchBanners();
      } else {
        setFormError(res.error?.message || 'Erro ao criar banner');
      }
    }
    setModalLoading(false);
  };

  // Filtered banners
  const filteredBanners = useMemo(() => {
    const now = new Date();
    return banners.filter((banner) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = banner.title.toLowerCase().includes(q);
        const matchSub = (banner.subtitle || '').toLowerCase().includes(q);
        const matchDesc = (banner.description || '').toLowerCase().includes(q);
        if (!matchTitle && !matchSub && !matchDesc) return false;
      }

      // Placement
      if (selectedPlacement !== 'all' && banner.placement !== selectedPlacement) {
        return false;
      }

      // Audience
      if (selectedAudience !== 'all' && banner.target_audience !== selectedAudience) {
        return false;
      }

      // Status
      if (selectedStatus === 'active' && !banner.is_active) return false;
      if (selectedStatus === 'paused' && banner.is_active) return false;
      if (selectedStatus === 'scheduled') {
        if (!banner.starts_at || new Date(banner.starts_at) <= now) return false;
      }
      if (selectedStatus === 'expired') {
        if (!banner.expires_at || new Date(banner.expires_at) >= now) return false;
      }

      return true;
    });
  }, [banners, searchQuery, selectedPlacement, selectedAudience, selectedStatus]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    const total = banners.length;
    const active = banners.filter((b) => b.is_active).length;
    const totalImpressions = banners.reduce((acc, b) => acc + (b.impression_count || 0), 0);
    const totalClicks = banners.reduce((acc, b) => acc + (b.click_count || 0), 0);
    const ctr = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(1) : '0.0';

    return { total, active, totalImpressions, totalClicks, ctr };
  }, [banners]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Flag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Gestão de Banners & Comunicação
              </h2>
              <p className="text-xs text-slate-400">
                Placements dinâmicos, segmentação de público, agendamento de veiculação e análise de engajamento
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchBanners}
            disabled={loading}
            className="p-2 text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/80 rounded-xl transition-all"
            title="Atualizar lista"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-semibold text-xs rounded-xl shadow-lg shadow-amber-500/10 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo Banner
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Total de Banners</span>
            <Layers className="w-4 h-4 text-slate-500" />
          </div>
          <div className="text-2xl font-bold text-white">{metrics.total}</div>
          <div className="text-[11px] text-slate-500 mt-1">Configurados no app</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Banners Ativos</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400">{metrics.active}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            {metrics.total > 0 ? `${Math.round((metrics.active / metrics.total) * 100)}% ativos` : '0%'}
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Total de Impressões</span>
            <Eye className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-indigo-400">
            {metrics.totalImpressions.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Exibições registradas</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Cliques & CTR Médio</span>
            <MousePointerClick className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-400">{metrics.totalClicks.toLocaleString()}</span>
            <span className="text-xs font-semibold text-amber-300/80 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
              {metrics.ctr}% CTR
            </span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Taxa de interação total</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar título ou conteúdo..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500/60"
            />
          </div>

          {/* Placement Filter */}
          <div>
            <select
              value={selectedPlacement}
              onChange={(e) => setSelectedPlacement(e.target.value)}
              className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700/80 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500/60"
            >
              <option value="all">Todos os Placements</option>
              {PLACEMENTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          {/* Audience Filter */}
          <div>
            <select
              value={selectedAudience}
              onChange={(e) => setSelectedAudience(e.target.value)}
              className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700/80 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500/60"
            >
              <option value="all">Todo o Público</option>
              {AUDIENCES.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700/80 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500/60"
            >
              <option value="all">Todos os Status</option>
              <option value="active">Somente Ativos</option>
              <option value="paused">Somente Pausados</option>
              <option value="scheduled">Somente Agendados (Futuros)</option>
              <option value="expired">Somente Expirados</option>
            </select>
          </div>
        </div>
      </div>

      {/* Banners List */}
      <div className="space-y-4">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-500 bg-slate-900/80 rounded-2xl border border-slate-800">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-amber-500" />
            Carregando banners e campanhas...
          </div>
        ) : filteredBanners.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500 bg-slate-900/80 rounded-2xl border border-slate-800">
            Nenhum banner encontrado para os filtros selecionados.
          </div>
        ) : (
          filteredBanners.map((banner) => {
            const placementObj = PLACEMENTS.find((p) => p.id === banner.placement);
            const audienceObj = AUDIENCES.find((a) => a.id === banner.target_audience);
            const isToggling = togglingId === banner.id;
            const now = new Date();
            const isScheduledFuture = banner.starts_at && new Date(banner.starts_at) > now;
            const isExpired = banner.expires_at && new Date(banner.expires_at) < now;
            const ctr =
              banner.impression_count > 0
                ? ((banner.click_count / banner.impression_count) * 100).toFixed(1)
                : '0.0';

            return (
              <div
                key={banner.id}
                className={`bg-slate-900/80 border transition-all rounded-2xl p-5 space-y-4 ${
                  banner.is_active
                    ? 'border-slate-800 hover:border-slate-700'
                    : 'border-slate-800/50 opacity-75'
                }`}
              >
                {/* Banner Header Info */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Status Badge */}
                    {isExpired ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-500/10 text-red-400 border border-red-500/20 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Expirado
                      </span>
                    ) : isScheduledFuture ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Agendado
                      </span>
                    ) : banner.is_active ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Ativo
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-700/40 text-slate-400 border border-slate-600/30 flex items-center gap-1">
                        <XCircle className="w-3 h-3" /> Pausado
                      </span>
                    )}

                    {/* Placement Badge */}
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-800 text-slate-300 border border-slate-700">
                      📍 {placementObj ? placementObj.label : banner.placement}
                    </span>

                    {/* Target Audience Badge */}
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${
                        audienceObj ? audienceObj.color : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      🎯 {audienceObj ? audienceObj.label : banner.target_audience}
                    </span>

                    {/* Priority Badge */}
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/20">
                      Prioridade {banner.priority}
                    </span>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-2 self-end md:self-auto">
                    {/* Toggle Active Switch */}
                    <button
                      onClick={() => handleToggleActive(banner)}
                      disabled={isToggling}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                        banner.is_active
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                          : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {isToggling ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : banner.is_active ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <X className="w-3.5 h-3.5" />
                      )}
                      {banner.is_active ? 'Ativo' : 'Pausado'}
                    </button>

                    {/* Edit Button */}
                    <button
                      onClick={() => handleOpenEdit(banner)}
                      className="p-1.5 text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/80 rounded-xl transition-all cursor-pointer"
                      title="Editar banner"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    {/* Delete Button */}
                    <button
                      onClick={() => handleDelete(banner.id)}
                      className="p-1.5 text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-xl transition-all cursor-pointer"
                      title="Excluir banner"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Live Mockup Preview of the Banner */}
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-amber-400" /> Pré-visualização no Aplicativo Mobile
                  </div>

                  <div
                    className="relative overflow-hidden rounded-xl border border-slate-700/60 p-4 shadow-lg transition-all"
                    style={{
                      backgroundColor: banner.bg_color || '#1E293B',
                      color: banner.text_color || '#FFFFFF',
                    }}
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div className="space-y-1.5 max-w-xl">
                        {banner.badge_text && (
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide bg-amber-400 text-slate-950">
                            {banner.badge_text}
                          </span>
                        )}
                        <h4 className="text-sm sm:text-base font-bold tracking-tight">
                          {banner.title}
                        </h4>
                        {banner.subtitle && (
                          <p className="text-xs opacity-90 font-medium">{banner.subtitle}</p>
                        )}
                        {banner.description && (
                          <p className="text-[11px] opacity-75 line-clamp-2">{banner.description}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        {banner.action_label && (
                          <button
                            type="button"
                            className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md transition-all flex items-center gap-1 cursor-default"
                          >
                            <span>{banner.action_label}</span>
                            {banner.action_type === 'open_url' && <ExternalLink className="w-3 h-3" />}
                          </button>
                        )}
                        {banner.secondary_action_label && (
                          <button
                            type="button"
                            className="px-2.5 py-1.5 rounded-lg text-xs opacity-80 hover:opacity-100 font-medium cursor-default"
                          >
                            {banner.secondary_action_label}
                          </button>
                        )}
                      </div>
                    </div>

                    {banner.dismissible && (
                      <div className="absolute top-2 right-2 opacity-50 hover:opacity-100">
                        <X className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Metrics & Schedule details */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                  <div>
                    <span className="text-slate-500">Impressões:</span>{' '}
                    <strong className="text-slate-200">
                      {banner.impression_count.toLocaleString()}
                    </strong>
                    {banner.max_impressions && (
                      <span className="text-slate-500 text-[10px]"> / {banner.max_impressions} max</span>
                    )}
                  </div>

                  <div>
                    <span className="text-slate-500">Cliques:</span>{' '}
                    <strong className="text-slate-200">
                      {banner.click_count.toLocaleString()}
                    </strong>{' '}
                    <span className="text-amber-400/90 font-semibold">({ctr}% CTR)</span>
                  </div>

                  <div>
                    <span className="text-slate-500">Início:</span>{' '}
                    <span className="text-slate-300">
                      {banner.starts_at
                        ? new Date(banner.starts_at).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Imediato'}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500">Término:</span>{' '}
                    <span className="text-slate-300">
                      {banner.expires_at
                        ? new Date(banner.expires_at).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Sem expiração'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {editingBanner ? 'Editar Banner' : 'Novo Banner'}
                </h3>
                <p className="text-xs text-slate-400">
                  Configure a exibição, segmentação e ação do banner no aplicativo
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-400 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmitModal} className="space-y-4">
              {/* Título & Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-medium text-slate-300">
                    Título Principal <span className="text-amber-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Desbloqueie Planos Devocionais"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500/60"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Tag / Badge</label>
                  <input
                    type="text"
                    placeholder="Ex: NOVO, OFERTA"
                    value={formData.badge_text || ''}
                    onChange={(e) => setFormData({ ...formData, badge_text: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500/60"
                  />
                </div>
              </div>

              {/* Subtítulo */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Subtítulo (Chamada)</label>
                <input
                  type="text"
                  placeholder="Ex: Acesso ilimitado a comentários teológicos e narração com áudio HD."
                  value={formData.subtitle || ''}
                  onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500/60"
                />
              </div>

              {/* Placement & Segmentação */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">
                    Posicionamento (Placement) <span className="text-amber-400">*</span>
                  </label>
                  <select
                    value={formData.placement}
                    onChange={(e) =>
                      setFormData({ ...formData, placement: e.target.value as BannerPlacement })
                    }
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500/60"
                  >
                    {PLACEMENTS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">
                    Segmentação de Público <span className="text-amber-400">*</span>
                  </label>
                  <select
                    value={formData.target_audience}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        target_audience: e.target.value as BannerTargetAudience,
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500/60"
                  >
                    {AUDIENCES.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Ação & Destino */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Tipo de Ação</label>
                  <select
                    value={formData.action_type}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        action_type: e.target.value as BannerActionType,
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500/60"
                  >
                    {ACTION_TYPES.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-medium text-slate-300">
                    URL ou Rota de Destino
                  </label>
                  <input
                    type="text"
                    placeholder="https://... ou /premium ou rota interna"
                    value={formData.action_url || ''}
                    onChange={(e) => setFormData({ ...formData, action_url: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500/60"
                  />
                </div>
              </div>

              {/* Rótulo do Botão & Prioridade */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Texto do Botão CTA</label>
                  <input
                    type="text"
                    placeholder="Saiba Mais"
                    value={formData.action_label || ''}
                    onChange={(e) => setFormData({ ...formData, action_label: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500/60"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Botão Secundário</label>
                  <input
                    type="text"
                    placeholder="Ex: Agora não"
                    value={formData.secondary_action_label || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, secondary_action_label: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500/60"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">
                    Prioridade (1 - 1000)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    value={formData.priority}
                    onChange={(e) =>
                      setFormData({ ...formData, priority: parseInt(e.target.value) || 10 })
                    }
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500/60"
                  />
                </div>
              </div>

              {/* Agendamento */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">
                    Início da Veiculação (Opcional)
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.starts_at || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, starts_at: e.target.value || null })
                    }
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500/60"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">
                    Término da Veiculação (Opcional)
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.expires_at || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, expires_at: e.target.value || null })
                    }
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500/60"
                  />
                </div>
              </div>

              {/* Estilização & Cores */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Cor de Fundo (HEX)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.bg_color || '#1E293B'}
                      onChange={(e) => setFormData({ ...formData, bg_color: e.target.value })}
                      className="w-8 h-8 rounded border border-slate-700 bg-transparent cursor-pointer"
                    />
                    <input
                      type="text"
                      value={formData.bg_color || '#1E293B'}
                      onChange={(e) => setFormData({ ...formData, bg_color: e.target.value })}
                      className="flex-1 px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Cor do Texto (HEX)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.text_color || '#FFFFFF'}
                      onChange={(e) => setFormData({ ...formData, text_color: e.target.value })}
                      className="w-8 h-8 rounded border border-slate-700 bg-transparent cursor-pointer"
                    />
                    <input
                      type="text"
                      value={formData.text_color || '#FFFFFF'}
                      onChange={(e) => setFormData({ ...formData, text_color: e.target.value })}
                      className="flex-1 px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white font-mono"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-5">
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.dismissible}
                      onChange={(e) => setFormData({ ...formData, dismissible: e.target.checked })}
                      className="rounded border-slate-700 text-amber-500 focus:ring-amber-500/20"
                    />
                    Permitir Fechar (Dismiss)
                  </label>
                </div>
              </div>

              {/* Preview no Modal */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Pré-visualização Instantânea
                </span>
                <div
                  className="p-3 rounded-lg border border-slate-700/60 flex items-center justify-between"
                  style={{
                    backgroundColor: formData.bg_color || '#1E293B',
                    color: formData.text_color || '#FFFFFF',
                  }}
                >
                  <div className="space-y-1">
                    {formData.badge_text && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase bg-amber-400 text-slate-950">
                        {formData.badge_text}
                      </span>
                    )}
                    <div className="text-xs font-bold">{formData.title || 'Título do Banner'}</div>
                    {formData.subtitle && (
                      <div className="text-[11px] opacity-90">{formData.subtitle}</div>
                    )}
                  </div>
                  {formData.action_label && (
                    <span className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 font-bold text-[10px]">
                      {formData.action_label}
                    </span>
                  )}
                </div>
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-xl transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-semibold text-xs rounded-xl shadow-lg transition-all cursor-pointer"
                >
                  {modalLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  {editingBanner ? 'Salvar Alterações' : 'Criar Banner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Banners;
