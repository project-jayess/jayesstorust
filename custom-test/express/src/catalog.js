import { Router } from "jayess:express";
import { get } from "jayess:object";
import { queryParam } from "jayess:http";

export function createCatalog() {
  const catalog = Router();
  catalog.get("/items{/:id}", (req, res) => res.json({
    id: get(req.params, "id"), base: req.baseUrl, query: queryParam(req, "page"),
  }));
  catalog.get("/files/*path", (req, res) => res.send(get(req.params, "path") ?? ""));
  return catalog;
}
