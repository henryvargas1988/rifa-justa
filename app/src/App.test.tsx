import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

describe('App - flujo principal de participantes y sorteo', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renderiza el título RifaJusta, permite agregar jugadores manualmente y sortear', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'RifaJusta' })).toBeInTheDocument();

    const nameInput = screen.getByLabelText('Nombre del jugador');
    const levelSelect = screen.getByLabelText('Nivel del jugador');
    const addBtn = screen.getByRole('button', { name: 'Agregar' });

    fireEvent.change(nameInput, { target: { value: 'Adrian' } });
    fireEvent.change(levelSelect, { target: { value: '5' } });
    fireEvent.click(addBtn);

    fireEvent.change(nameInput, { target: { value: 'Walter' } });
    fireEvent.change(levelSelect, { target: { value: '4' } });
    fireEvent.click(addBtn);

    expect(screen.getByText('Participantes (2)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Sortear equipos' }));

    expect(screen.getByRole('heading', { name: 'EQUIPO 1' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'EQUIPO 2' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Re-sortear equipos' })).toBeInTheDocument();
  });

  it('importa lista pegada, permite editar, muestra errores explícitos y persiste en localStorage', () => {
    const { unmount } = render(<App />);

    fireEvent.click(screen.getByRole('tab', { name: 'Pegar lista' }));
    const textarea = screen.getByLabelText('Texto de lista de participantes');

    // Error explícito si está vacío
    fireEvent.click(screen.getByRole('button', { name: 'Importar lista' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/no se encontraron participantes/i);

    fireEvent.change(textarea, {
      target: { value: '1. Mino (4)\n2. Betho 3\n3. Gabo' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Importar lista' }));

    expect(screen.getByText('Participantes (3)')).toBeInTheDocument();

    // Editar nombre y nivel de Gabo
    const gaboInput = screen.getByLabelText('Nombre de Gabo');
    fireEvent.change(gaboInput, { target: { value: 'Gabriel' } });
    expect(screen.getByDisplayValue('Gabriel')).toBeInTheDocument();

    // Aumentar a 4 equipos y verificar error por falta de jugadores
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar equipos' }));
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar equipos' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sortear equipos' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/al menos 4 participantes/i);

    // Recargar componente y verificar persistencia
    unmount();
    render(<App />);
    expect(screen.getByText('Participantes (3)')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Gabriel')).toBeInTheDocument();
  });

  it('copia el resultado formateado al portapapeles', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Pegar lista' }));
    fireEvent.change(screen.getByLabelText('Texto de lista de participantes'), {
      target: { value: 'Adrian 4, Walter 4, Mino 3, Betho 3' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Importar lista' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sortear equipos' }));
    fireEvent.click(screen.getByRole('button', { name: 'Copiar texto' }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
    });
    expect(writeText.mock.calls[0][0]).toContain('EQUIPO 1');
    expect(writeText.mock.calls[0][0]).toContain('EQUIPO 2');
    expect(writeText.mock.calls[0][0]).not.toMatch(/Nivel|Prom|N4|N3/i);
    expect(screen.getByRole('button', { name: '¡Copiado!' })).toBeInTheDocument();
  });

  it('genera múltiples opciones y oculta niveles por defecto salvo que se active la vista previa', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Pegar lista' }));
    fireEvent.change(screen.getByLabelText('Texto de lista de participantes'), {
      target: { value: 'Adrian 5, Walter 4, Mino 3, Betho 2, Gabo 3, Mario 4' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Importar lista' }));

    fireEvent.click(screen.getByRole('button', { name: 'Aumentar opciones' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sortear equipos' }));

    expect(screen.getByRole('heading', { name: 'OPCIÓN 1' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'OPCIÓN 2' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Descargar todas (1 imagen)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Descargar por separado' })).toBeInTheDocument();

    // Por defecto no muestra niveles en las tarjetas
    expect(screen.queryByText(/Diferencia máxima de nivel/i)).not.toBeInTheDocument();

    // Al activar vista previa, muestra las métricas de balance
    fireEvent.click(screen.getByLabelText('Mostrar niveles (solo vista previa)'));
    expect(screen.getAllByText(/Diferencia máxima de nivel/i).length).toBeGreaterThan(0);
  });

  it('conserva jugadores en el catálogo al limpiar lista y autocompleta niveles al importar', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('tab', { name: 'Pegar lista' }));
    fireEvent.change(screen.getByLabelText('Texto de lista de participantes'), {
      target: { value: 'Gabo 5\nWalter 4' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Importar lista' }));

    // Mientras están en la lista actual, no se duplican como habituales disponibles
    expect(screen.queryByLabelText('Habituales disponibles')).not.toBeInTheDocument();

    // Limpiar la lista del partido muestra los habituales disponibles sin borrar el historial
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar lista' }));
    expect(screen.getByText('Participantes (0)')).toBeInTheDocument();
    expect(screen.getByText(/Habituales \(2\)/)).toBeInTheDocument();

    // Importar lista nueva sin niveles -> autocompleta Gabo (5) y Walter (4)
    fireEvent.change(screen.getByLabelText('Texto de lista de participantes'), {
      target: { value: 'Gabo\nWalter\nNuevo' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Importar lista' }));

    expect(screen.getByLabelText('Nivel de Gabo')).toHaveValue('5');
    expect(screen.getByLabelText('Nivel de Walter')).toHaveValue('4');
    expect(screen.getByLabelText('Nivel de Nuevo')).toHaveValue('3');

    // Todos son de 1 palabra -> no muestra el botón Acortar a 1er nombre
    expect(screen.queryByRole('button', { name: 'Acortar a 1er nombre' })).not.toBeInTheDocument();
  });

  it('importa participantes desde foto con vista previa editable y valida archivos no imagen', async () => {
    (
      window as unknown as { __RIFA_JUSTA_OCR_ENGINE__?: unknown }
    ).__RIFA_JUSTA_OCR_ENGINE__ = vi.fn(async () => '1. Adr1an\n2. Walter (4)');

    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Desde foto' }));

    const fileInput = screen.getByLabelText('Seleccionar imagen o tomar foto');

    // Archivo no imagen -> error explícito
    const badFile = new File(['texto'], 'notas.txt', { type: 'text/plain' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/imagen válido/i);
    });

    // Imagen válida -> vista previa editable -> corregir nombre -> confirmar
    const imgFile = new File(['png'], 'lista.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [imgFile] } });

    const preview = await screen.findByLabelText('Vista previa editable de nombres reconocidos');
    expect(preview).toHaveValue('Adr1an\nWalter (4)');

    fireEvent.change(preview, { target: { value: 'Adrian\nWalter (4)' } });
    fireEvent.click(screen.getByRole('button', { name: 'Importar nombres' }));

    expect(screen.getByText('Participantes (2)')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Adrian')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Walter')).toBeInTheDocument();

    delete (window as unknown as { __RIFA_JUSTA_OCR_ENGINE__?: unknown })
      .__RIFA_JUSTA_OCR_ENGINE__;
  });

  it('permite personalizar colores por equipo en la misma pantalla y restablecer defaults', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Pegar lista' }));
    fireEvent.change(screen.getByLabelText('Texto de lista de participantes'), {
      target: { value: 'Adrian, Walter, Mino, Betho' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Importar lista' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sortear equipos' }));

    fireEvent.click(screen.getByRole('button', { name: 'Colores' }));

    const redBtn = screen.getByLabelText('Equipo 1 color Rojo');
    fireEvent.click(redBtn);
    expect(redBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Restablecer colores por defecto' }));
    expect(screen.getByLabelText('Equipo 1 color Negro')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Equipo 2 color Blanco')).toHaveAttribute('aria-pressed', 'true');
  });

  it('permite pegar una imagen con el botón Pegar imagen y con Cmd+V en Desde foto', async () => {
    (
      window as unknown as { __RIFA_JUSTA_OCR_ENGINE__?: unknown }
    ).__RIFA_JUSTA_OCR_ENGINE__ = vi.fn(async () => '1. Henry\n2. Gabo');

    const blob = new Blob(['png-bytes'], { type: 'image/png' });
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        read: vi.fn().mockResolvedValue([
          {
            types: ['image/png'],
            getType: vi.fn().mockResolvedValue(blob),
          },
        ]),
      },
      configurable: true,
    });

    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Desde foto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pegar imagen (Cmd+V / Ctrl+V)' }));

    const preview = await screen.findByLabelText('Vista previa editable de nombres reconocidos');
    expect(preview).toHaveValue('Henry\nGabo');

    delete (window as unknown as { __RIFA_JUSTA_OCR_ENGINE__?: unknown })
      .__RIFA_JUSTA_OCR_ENGINE__;
  });

  it('evita duplicados al usar Sumar a la lista o Agregar uno', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('tab', { name: 'Pegar lista' }));
    fireEvent.change(screen.getByLabelText('Texto de lista de participantes'), {
      target: { value: 'Gabo\nAarón' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Importar lista' }));
    expect(screen.getByText('Participantes (2)')).toBeInTheDocument();

    // Sumar a la lista con repetidos (sin importar mayúsculas/tildes) y 1 nuevo
    fireEvent.change(screen.getByLabelText('Texto de lista de participantes'), {
      target: { value: 'gabo\naaron\nWalter' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar a los 2 actuales' }));
    expect(screen.getByText('Participantes (3)')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Se sumaron 1 jugador (2 ya estaban en la lista).',
    );

    // Agregar uno con nombre repetido -> muestra aviso
    fireEvent.click(screen.getByRole('tab', { name: 'Agregar uno' }));
    fireEvent.change(screen.getByPlaceholderText('Nombre del jugador'), {
      target: { value: 'Walter' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Walter ya está en la lista/i);
    expect(screen.getByText('Participantes (3)')).toBeInTheDocument();
  });

  it('permite sumar un jugador rápido al pie de Participantes y expandir Habituales', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('tab', { name: 'Pegar lista' }));
    fireEvent.change(screen.getByLabelText('Texto de lista de participantes'), {
      target: { value: 'Ana\nLuis\nCarlos\nSofia\nPedro\nMarta\nLucia\nDiego' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Importar lista' }));
    expect(screen.getByText('Participantes (8)')).toBeInTheDocument();

    // Agregar rápido desde el pie de Participantes sin cambiar de pestaña
    fireEvent.change(screen.getByLabelText('Agregar otro jugador'), {
      target: { value: 'Invitado' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sumar' }));
    expect(screen.getByText('Participantes (9)')).toBeInTheDocument();

    // Limpiar lista -> Habituales muestra 6 y el botón Ver todos (9)
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar lista' }));
    expect(screen.getByRole('button', { name: 'Ver todos (9)' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ver todos (9)' }));
    expect(screen.getByRole('button', { name: 'Mostrar menos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reutilizar a Invitado' })).toBeInTheDocument();
  });

  it('copia la lista numerada de participantes sin niveles al portapapeles', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Pegar lista' }));
    fireEvent.change(screen.getByLabelText('Texto de lista de participantes'), {
      target: { value: 'Sebas 3\nWalter 5' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Importar lista' }));

    fireEvent.click(screen.getByRole('button', { name: 'Copiar lista' }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('1. Sebas\n2. Walter');
    });
    expect(screen.getByRole('button', { name: 'Copiado' })).toBeInTheDocument();
  });
});
