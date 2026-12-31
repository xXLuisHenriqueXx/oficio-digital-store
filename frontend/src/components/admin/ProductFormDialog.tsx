import { AlertCircle, Loader2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  createAdminProduct,
  updateAdminProduct,
  type AdminProduct,
} from '@/api/admin';
import { ApiError } from '@/api/client';
import { FormField } from '@/components/common/FormField';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

const COVER_SWATCHES = ['#1E3A5F', '#2F4858', '#274C5E', '#375A47', '#334155', '#3B3A4D'];
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX_REGEX = /^#[0-9a-fA-F]{6}$/;

function slugifyTitle(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function centsToReaisInput(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',');
}

function parseReaisToCents(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.round(parsed * 100);
}

interface ProductFormErrors {
  title?: string;
  slug?: string;
  subtitle?: string;
  description?: string;
  category?: string;
  creatorName?: string;
  format?: string;
  price?: string;
  coverColor?: string;
}

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: AdminProduct | null;
  onSaved: () => Promise<void> | void;
}

export function ProductFormDialog({
  open,
  onOpenChange,
  product,
  onSaved,
}: ProductFormDialogProps) {
  const isEditing = Boolean(product);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [creatorName, setCreatorName] = useState('');
  const [format, setFormat] = useState('');
  const [priceReais, setPriceReais] = useState('');
  const [coverColor, setCoverColor] = useState(COVER_SWATCHES[0] ?? '#1E3A5F');
  const [active, setActive] = useState(true);

  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (product) {
      setTitle(product.title);
      setSlug(product.slug);
      setSlugTouched(true);
      setSubtitle(product.subtitle);
      setDescription(product.description);
      setCategory(product.category);
      setCreatorName(product.creatorName);
      setFormat(product.format);
      setPriceReais(centsToReaisInput(product.priceCents));
      setCoverColor(product.coverColor);
      setActive(product.active);
    } else {
      setTitle('');
      setSlug('');
      setSlugTouched(false);
      setSubtitle('');
      setDescription('');
      setCategory('');
      setCreatorName('');
      setFormat('');
      setPriceReais('');
      setCoverColor('#1E3A5F');
      setActive(true);
    }

    setErrors({});
    setSubmitError(null);
  }, [open, product]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSubmitError(null);
    const nextErrors: ProductFormErrors = {};
    const priceCents = parseReaisToCents(priceReais);

    if (title.trim().length < 2) nextErrors.title = 'Informe um título com ao menos 2 caracteres.';
    if (!SLUG_REGEX.test(slug.trim())) {
      nextErrors.slug = 'Use apenas letras minúsculas, números e hífens.';
    }
    if (subtitle.trim().length < 2) nextErrors.subtitle = 'Informe um subtítulo.';
    if (description.trim().length < 10) {
      nextErrors.description = 'A descrição deve ter ao menos 10 caracteres.';
    }
    if (category.trim().length < 2) nextErrors.category = 'Informe a categoria.';
    if (creatorName.trim().length < 2) nextErrors.creatorName = 'Informe o nome do produtor.';
    if (format.trim().length < 2) nextErrors.format = 'Informe o formato do material.';
    if (!priceCents) nextErrors.price = 'Informe um preço válido maior que zero (ex.: 79,00).';
    if (!HEX_REGEX.test(coverColor.trim())) {
      nextErrors.coverColor = 'Use uma cor hexadecimal válida (ex.: #1E3A5F).';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !priceCents) return;

    const payload = {
      title: title.trim(),
      slug: slug.trim(),
      subtitle: subtitle.trim(),
      description: description.trim(),
      category: category.trim(),
      creatorName: creatorName.trim(),
      format: format.trim(),
      priceCents,
      coverColor: coverColor.trim(),
      active,
    };

    setSubmitting(true);
    try {
      if (product) {
        await updateAdminProduct(product.id, payload);
      } else {
        await createAdminProduct(payload);
      }
      await onSaved();
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'PRODUCT_SLUG_ALREADY_EXISTS') {
          setErrors((prev) => ({ ...prev, slug: 'Já existe um produto com este slug.' }));
        }
        setSubmitError(err.message);
      } else {
        setSubmitError('Não foi possível salvar o produto.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar produto' : 'Novo produto'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Atualize os dados do produto no catálogo. Pedidos já criados mantêm o valor histórico.'
              : 'Preencha as informações para publicar um novo produto digital na vitrine.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormField id="prod-title" label="Título" error={errors.title}>
            {(a11y) => (
              <Input
                {...a11y}
                value={title}
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setTitle(nextTitle);
                  if (!isEditing && !slugTouched) {
                    setSlug(slugifyTitle(nextTitle));
                  }
                }}
                placeholder="Ex.: Guia Prático de TypeScript"
                disabled={submitting}
              />
            )}
          </FormField>

          <FormField
            id="prod-slug"
            label="Slug"
            hint="Identificador usado na URL do produto."
            error={errors.slug}
          >
            {(a11y) => (
              <Input
                {...a11y}
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase());
                }}
                placeholder="guia-pratico-typescript"
                className="font-mono text-xs"
                disabled={submitting}
              />
            )}
          </FormField>

          <FormField id="prod-subtitle" label="Subtítulo" error={errors.subtitle}>
            {(a11y) => (
              <Input
                {...a11y}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Resumo curto exibido no detalhe"
                disabled={submitting}
              />
            )}
          </FormField>

          <FormField id="prod-description" label="Descrição" error={errors.description}>
            {(a11y) => (
              <Textarea
                {...a11y}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva o que o comprador recebe e para quem o material foi feito."
                disabled={submitting}
              />
            )}
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField id="prod-category" label="Categoria" error={errors.category}>
              {(a11y) => (
                <Input
                  {...a11y}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Engenharia de Software"
                  disabled={submitting}
                />
              )}
            </FormField>

            <FormField id="prod-creator" label="Produtor" error={errors.creatorName}>
              {(a11y) => (
                <Input
                  {...a11y}
                  value={creatorName}
                  onChange={(e) => setCreatorName(e.target.value)}
                  placeholder="Nome do criador"
                  disabled={submitting}
                />
              )}
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField id="prod-format" label="Formato" error={errors.format}>
              {(a11y) => (
                <Input
                  {...a11y}
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  placeholder="PDF + Planilhas"
                  disabled={submitting}
                />
              )}
            </FormField>

            <FormField id="prod-price" label="Preço (R$)" error={errors.price}>
              {(a11y) => (
                <Input
                  {...a11y}
                  inputMode="decimal"
                  value={priceReais}
                  onChange={(e) => setPriceReais(e.target.value)}
                  placeholder="79,00"
                  className="tabular-nums"
                  disabled={submitting}
                />
              )}
            </FormField>
          </div>

          <FormField id="prod-color" label="Cor da capa" error={errors.coverColor}>
            {(a11y) => (
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1.5">
                  {COVER_SWATCHES.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => setCoverColor(swatch)}
                      aria-label={`Selecionar cor ${swatch}`}
                      style={{ backgroundColor: swatch }}
                      className={`w-7 h-7 rounded-md border transition-transform cursor-pointer ${
                        coverColor.toUpperCase() === swatch.toUpperCase()
                          ? 'ring-2 ring-primary ring-offset-2 border-black/20'
                          : 'border-black/15'
                      }`}
                    />
                  ))}
                </div>
                <Input
                  {...a11y}
                  value={coverColor}
                  onChange={(e) => setCoverColor(e.target.value)}
                  placeholder="#1E3A5F"
                  className="w-28 font-mono text-xs uppercase"
                  disabled={submitting}
                />
              </div>
            )}
          </FormField>

          <div className="flex items-center justify-between rounded-md border border-border bg-[#F9FAFB] px-3.5 py-2.5">
            <div className="space-y-0.5">
              <Label htmlFor="prod-active">Produto ativo no catálogo</Label>
              <p className="text-xs text-muted-foreground">
                Itens inativos deixam de aparecer na vitrine pública.
              </p>
            </div>
            <Switch
              id="prod-active"
              checked={active}
              onCheckedChange={setActive}
              disabled={submitting}
            />
          </div>

          {submitError && (
            <Alert variant="destructive">
              <AlertCircle className="text-red-700" strokeWidth={1.5} />
              <AlertDescription className="text-sm opacity-100">{submitError}</AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />}
              {isEditing ? 'Salvar alterações' : 'Criar produto'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
