import React from "react";
import { useOptions } from "../contexts/OptionsContext";
import CardSearchPage from "../components/cards/CardSearchPage.jsx";
import { BASE_COLOR_OPTIONS, EN_SIDE_OPTIONS } from "../components/cards/constants.js";

const EN_CARD_TYPES = ["Character", "Event", "Climax"];

export default function ENCardList() {
	const { enProductList, neostandardMap, optionsLoading } = useOptions();

	return (
		<CardSearchPage
			titleKey="enCardList.title"
			subtitleKey="enCardList.subtitle"
			endpoint="/api/cards/en"
			optionsSource={enProductList}
			neostandardMap={neostandardMap}
			optionsLoading={optionsLoading}
			bilingual={false}
			soulParam="soul_min"
			colorOptions={BASE_COLOR_OPTIONS}
			sideOptions={EN_SIDE_OPTIONS}
			cardTypes={EN_CARD_TYPES}
			cardTypeLocalePrefix="enCardList.cardTypes"
			effectLabelKey="enCardList.labelAbilityText"
		/>
	);
}
