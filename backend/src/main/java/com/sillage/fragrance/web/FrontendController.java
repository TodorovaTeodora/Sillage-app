package com.sillage.fragrance.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class FrontendController {

	@GetMapping({
			"/",
			"/fragrances/{id}",
			"/designers",
			"/designers/{name}",
			"/collection",
			"/account",
			"/forgot-password",
			"/trusted-stores"
	})
	public String frontend() {
		return "forward:/index.html";
	}
}
