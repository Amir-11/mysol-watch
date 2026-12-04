import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Watchlist } from "@/components/scope/Watchlist";

const mint = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";

function setup(list: string[] = []) {
  const callbacks = { onAdd: vi.fn(), onSelect: vi.fn(), onRemove: vi.fn() };
  render(<Watchlist list={list} tokens={undefined} loading={false} selected={null} {...callbacks} />);
  return callbacks;
}

afterEach(cleanup);

describe("Watchlist controls", () => {
  it("adds the trimmed contract address", () => {
    const { onAdd } = setup();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: ` ${mint} ` } });
    fireEvent.click(screen.getByRole("button", { name: "Add coin" }));
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(mint);
  });

  it("does not add an invalid address", () => {
    const { onAdd } = setup();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "invalid-address" } });
    fireEvent.click(screen.getByRole("button", { name: "Add coin" }));
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("does not add an already tracked address", () => {
    const { onAdd } = setup([mint]);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: mint } });
    fireEvent.click(screen.getByRole("button", { name: "Add coin" }));
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("selects a coin even while market data is unavailable", () => {
    const { onSelect } = setup([mint]);
    fireEvent.click(screen.getByRole("button", { name: /^Select / }));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(mint);
  });

  it("removes a coin without selecting it", () => {
    const { onRemove, onSelect } = setup([mint]);
    fireEvent.click(screen.getByRole("button", { name: /^Remove / }));
    expect(onRemove).toHaveBeenCalledExactlyOnceWith(mint);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("favorites a coin without selecting or removing it", () => {
    const onToggleFavorite = vi.fn();
    const onSelect = vi.fn();
    const onRemove = vi.fn();
    render(<Watchlist list={[mint]} tokens={undefined} loading={false} selected={null} onAdd={vi.fn()} onSelect={onSelect} onRemove={onRemove} onToggleFavorite={onToggleFavorite} />);
    fireEvent.click(screen.getByRole("button", { name: /^Favorite / }));
    expect(onToggleFavorite).toHaveBeenCalledExactlyOnceWith(mint);
    expect(onSelect).not.toHaveBeenCalled();
    expect(onRemove).not.toHaveBeenCalled();
  });
});