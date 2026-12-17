import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NumberedTextarea } from './NumberedTextarea';

describe('NumberedTextarea', () => {
  it('muestra numeración no editable y conteo de líneas con texto', () => {
    const { container } = render(
      <NumberedTextarea
        ariaLabel="Lista de prueba"
        value={'Ana\nLuis\nCarlos\n'}
        onChange={vi.fn()}
      />,
    );

    const gutter = container.querySelector('.numbered-textarea-gutter');
    expect(gutter).not.toBeNull();
    expect(gutter?.getAttribute('aria-hidden')).toBe('true');

    const lineNums = Array.from(
      container.querySelectorAll('.numbered-textarea-line-num'),
    ).map((el) => el.textContent);
    expect(lineNums).toEqual(['1', '2', '3', '4']);

    expect(screen.getByText('3 líneas con texto')).toBeInTheDocument();
  });

  it('propaga onChange al editar el textarea', () => {
    const handleChange = vi.fn();
    render(
      <NumberedTextarea
        ariaLabel="Lista editable"
        value="Ana"
        onChange={handleChange}
      />,
    );

    fireEvent.change(screen.getByLabelText('Lista editable'), {
      target: { value: 'Ana\nLuis' },
    });

    expect(handleChange).toHaveBeenCalledWith('Ana\nLuis');
  });
});
