import { QueryTypes } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import type {
  FormResponseCampoPreenchido,
  FormResponseDetail,
  FormResponseItemAttributes,
  FormResponseListItem,
  FormResponsePorDiariaGroup,
  FormularioPendenteItem,
  ListFormResponsesFilters,
  FormResponseExportRow,
  ListPendentesParaDiariaInput,
} from '../interfaces/form_response_interface.js';
import type { FormFieldTipo } from '../enum/index.js';
import type { FormTemplateTipo } from '../enum/form_template_tipo_enum.js';
import { FORM_TEMPLATE_TIPO } from '../enum/form_template_tipo_enum.js';
import { FORM_VERSION_CONTEXTO_TIPO } from '../enum/form_version_contexto_tipo_enum.js';
import { formResponseRepository } from '../repositories/form_response_repository.js';
import { formVersionRepository } from '../repositories/form_version_repository.js';
import type {
  FormResponsesPorDiariaQuerySchema,
  ListFormResponsesQuerySchema,
} from '../schemas/list_form_responses_schema.js';

type ResponseRow = NonNullable<Awaited<ReturnType<typeof formResponseRepository.findById>>>;

interface PlainVersao {
  id: number;
  versao: number;
  template?: { id: number; nome: string; tipo: FormTemplateTipo };
}

interface PlainItem extends FormResponseItemAttributes {
  campo?: { id: number; label: string; tipo: FormFieldTipo; ordem: number };
}

interface PlainResponse {
  id: number;
  form_version_id: number;
  evento_id: number;
  diaria_id: number | null;
  ponto_id: number | null;
  user_id: number;
  enviado_em: Date;
  versao?: PlainVersao;
  itens?: PlainItem[];
}

interface DiariaRow {
  id: number;
  data: string;
}

interface PontoRow {
  id: number;
  foto_url: string | null;
  data_hora: Date;
}

export class FormResponseQueryService {
  async list(query: ListFormResponsesQuerySchema): Promise<PaginatedResult<FormResponseListItem>> {
    const pagination = parsePagination(query);
    const { rows, count } = await formResponseRepository.findAndCountAll(
      this.toFilters(query),
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows.map((row) => this.toListItem(row)), count, pagination);
  }

  async listByEventoId(eventoId: number): Promise<{ total: number; respostas: FormResponseListItem[] }> {
    const rows = await formResponseRepository.findAllForGrouping({ evento_id: eventoId });
    const respostas = rows.map((row) => this.toListItem(row));
    return { total: respostas.length, respostas };
  }

  async getById(id: number): Promise<FormResponseDetail> {
    const row = await formResponseRepository.findById(id);
    if (!row) {
      throw new AppError(404, 'Resposta de formulário não encontrada');
    }
    return this.toDetail(row);
  }

  async listAllForExport(filters: ListFormResponsesFilters): Promise<FormResponseExportRow[]> {
    const rows = await formResponseRepository.findAllWithDetails(filters);
    const exportRows: FormResponseExportRow[] = [];

    for (const row of rows) {
      const detail = await this.toDetail(row);
      for (const campo of detail.campos_preenchidos) {
        exportRows.push({
          resposta_id: detail.id,
          template_nome: detail.template.nome,
          template_tipo: detail.template.tipo,
          evento_id: detail.evento_id,
          diaria_id: detail.diaria_id,
          ponto_id: detail.ponto_id,
          user_id: detail.user_id,
          enviado_em: detail.enviado_em,
          campo_label: campo.label,
          campo_tipo: campo.tipo,
          valor: this.formatExportValor(campo.valor),
        });
      }

      if (detail.campos_preenchidos.length === 0) {
        exportRows.push({
          resposta_id: detail.id,
          template_nome: detail.template.nome,
          template_tipo: detail.template.tipo,
          evento_id: detail.evento_id,
          diaria_id: detail.diaria_id,
          ponto_id: detail.ponto_id,
          user_id: detail.user_id,
          enviado_em: detail.enviado_em,
          campo_label: '',
          campo_tipo: '',
          valor: '',
        });
      }
    }

    return exportRows;
  }

  async listGroupedByDiaria(
    query: FormResponsesPorDiariaQuerySchema,
  ): Promise<{ grupos: FormResponsePorDiariaGroup[] }> {
    const rows = await formResponseRepository.findAllForGrouping({
      evento_id: query.evento_id,
      user_id: query.user_id,
      template_tipo: query.template_tipo,
    });
    const diariaDates = await this.loadDiariaDates(rows);
    const groups = new Map<number | null, FormResponsePorDiariaGroup>();

    for (const row of rows) {
      const plain = this.toPlain(row);
      const diariaId = plain.diaria_id;
      if (!groups.has(diariaId)) {
        groups.set(diariaId, {
          diaria_id: diariaId,
          diaria_data: diariaId != null ? (diariaDates.get(diariaId) ?? null) : null,
          respostas: [],
        });
      }
      groups.get(diariaId)!.respostas.push(this.plainToListItem(plain));
    }

    return { grupos: [...groups.values()] };
  }

  async listPendentesParaDiaria(input: ListPendentesParaDiariaInput): Promise<FormularioPendenteItem[]> {
    const contexts = [
      { contexto_tipo: FORM_VERSION_CONTEXTO_TIPO.DIARIA, contexto_ref: input.diaria_id },
      { contexto_tipo: FORM_VERSION_CONTEXTO_TIPO.EVENTO, contexto_ref: input.evento_id },
      { contexto_tipo: FORM_VERSION_CONTEXTO_TIPO.TIPO_PONTO, contexto_ref: input.evento_id },
    ];

    const [versions, submittedVersionIds] = await Promise.all([
      formVersionRepository.findPublishedByContextos(contexts),
      formResponseRepository.findSubmittedVersionIdsByDiariaAndUser(
        input.diaria_id,
        input.user_id,
      ),
    ]);

    const submitted = new Set(submittedVersionIds);
    const pontos = new Set(input.pontos_registrados);
    const hasSaida = pontos.has('saida');

    return versions
      .filter((version) => !submitted.has(version.id))
      .filter((version) => this.isVersionRelevantForPontos(version.template.tipo, pontos, hasSaida))
      .map((version) => ({
        form_version_id: version.id,
        versao: version.versao,
        template_id: version.template.id,
        template_nome: version.template.nome,
        template_tipo: version.template.tipo,
        contexto_tipo: version.contexto_tipo,
        contexto_ref: version.contexto_ref,
      }));
  }

  toListItem(row: ResponseRow): FormResponseListItem {
    return this.plainToListItem(this.toPlain(row));
  }

  async toDetail(row: ResponseRow): Promise<FormResponseDetail> {
    const plain = this.toPlain(row);
    const template = plain.versao?.template;
    if (!template || plain.versao == null) {
      throw new AppError(500, 'Resposta sem versão ou template associado');
    }

    const itens = (plain.itens ?? []).slice().sort((a, b) => (a.campo?.ordem ?? 0) - (b.campo?.ordem ?? 0));

    const campos_preenchidos: FormResponseCampoPreenchido[] = itens.map((item) => {
      const tipo = item.campo?.tipo ?? 'texto';
      return {
        field_id: item.field_id,
        label: item.campo?.label ?? `Campo ${item.field_id}`,
        tipo,
        valor: this.resolveValor(tipo, item),
        valor_imagem_url: item.valor_imagem_url,
      };
    });

    const ponto = plain.ponto_id != null ? await this.loadPonto(plain.ponto_id) : null;

    return {
      id: plain.id,
      form_version_id: plain.form_version_id,
      versao: plain.versao.versao,
      template: {
        id: template.id,
        nome: template.nome,
        tipo: template.tipo,
      },
      evento_id: plain.evento_id,
      diaria_id: plain.diaria_id,
      ponto_id: plain.ponto_id,
      user_id: plain.user_id,
      enviado_em: plain.enviado_em.toISOString(),
      campos_preenchidos,
      ponto,
    };
  }

  private toPlain(row: ResponseRow): PlainResponse {
    return row.get({ plain: true }) as PlainResponse;
  }

  private plainToListItem(plain: PlainResponse): FormResponseListItem {
    const template = plain.versao?.template;
    if (!template) {
      throw new AppError(500, 'Resposta sem template associado');
    }

    return {
      id: plain.id,
      form_version_id: plain.form_version_id,
      template_id: template.id,
      template_nome: template.nome,
      template_tipo: template.tipo,
      evento_id: plain.evento_id,
      diaria_id: plain.diaria_id,
      ponto_id: plain.ponto_id,
      user_id: plain.user_id,
      enviado_em: plain.enviado_em.toISOString(),
    };
  }

  private formatExportValor(valor: string | number | boolean | null): string {
    if (valor == null) return '';
    if (typeof valor === 'boolean') return valor ? 'true' : 'false';
    return String(valor);
  }

  private resolveValor(
    tipo: FormFieldTipo,
    item: Pick<
      FormResponseItemAttributes,
      'valor_texto' | 'valor_numero' | 'valor_data' | 'valor_booleano' | 'valor_imagem_url'
    >,
  ): string | number | boolean | null {
    switch (tipo) {
      case 'numero':
        return item.valor_numero != null ? Number(item.valor_numero) : null;
      case 'data':
        return item.valor_data;
      case 'checkbox':
        return item.valor_booleano;
      case 'imagem':
        return item.valor_imagem_url;
      default:
        return item.valor_texto;
    }
  }

  private toFilters(query: ListFormResponsesQuerySchema): ListFormResponsesFilters {
    return {
      evento_id: query.evento_id,
      user_id: query.user_id,
      diaria_id: query.diaria_id,
      template_tipo: query.template_tipo,
      data_inicio: query.data_inicio,
      data_fim: query.data_fim,
    };
  }

  private isVersionRelevantForPontos(
    templateTipo: FormTemplateTipo,
    pontos: Set<string>,
    hasSaida: boolean,
  ): boolean {
    if (hasSaida) {
      return templateTipo === FORM_TEMPLATE_TIPO.RELATORIO || templateTipo === FORM_TEMPLATE_TIPO.CUSTOM;
    }

    if (templateTipo === FORM_TEMPLATE_TIPO.ENTRADA) {
      return !pontos.has('entrada');
    }

    if (templateTipo === FORM_TEMPLATE_TIPO.SAIDA) {
      return pontos.has('entrada');
    }

    return true;
  }

  private async loadDiariaDates(rows: ResponseRow[]): Promise<Map<number, string>> {
    const ids = [
      ...new Set(
        rows
          .map((row) => this.toPlain(row).diaria_id)
          .filter((id): id is number => id != null),
      ),
    ];
    if (!ids.length) return new Map();

    const result = await sequelize.query<DiariaRow>(
      'SELECT id, data FROM diarias WHERE id IN (:ids)',
      { replacements: { ids }, type: QueryTypes.SELECT },
    );

    return new Map(result.map((row) => [row.id, row.data]));
  }

  private async loadPonto(pontoId: number): Promise<FormResponseDetail['ponto']> {
    const rows = await sequelize.query<PontoRow>(
      'SELECT id, foto_url, data_hora FROM pontos WHERE id = :id LIMIT 1',
      { replacements: { id: pontoId }, type: QueryTypes.SELECT },
    );
    const ponto = rows[0];
    if (!ponto) return null;

    return {
      id: ponto.id,
      foto_url: ponto.foto_url,
      registrado_em: ponto.data_hora.toISOString(),
    };
  }
}

export const formResponseQueryService = new FormResponseQueryService();
